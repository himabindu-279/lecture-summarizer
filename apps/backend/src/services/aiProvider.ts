import { promises as fs } from 'node:fs';
import OpenAI from 'openai';
import { z } from 'zod';
import { isEnglishLanguage, toLanguageCode } from '../utils/language.js';
import { translateLectureNotes } from './translationProvider.js';

const lectureSchema = z.object({
  summary: z.string(),
  structuredNotes: z.array(
    z.object({
      heading: z.string(),
      bullets: z.array(z.string()),
    }),
  ),
  keywords: z.array(z.string()),
});

const modelName = process.env.OPENAI_MODEL || 'gpt-4.1-mini';
const openai = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

function fallbackKeywords(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 4);

  return [...new Set(words)].slice(0, 8);
}

function fallbackStructuredNotes(text: string): Array<{ heading: string; bullets: string[] }> {
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

  const chunks = [
    { heading: 'Core Ideas', bullets: sentences.slice(0, 4) },
    { heading: 'Important Details', bullets: sentences.slice(4, 8) },
    { heading: 'Study Reminders', bullets: sentences.slice(8, 12) },
  ].filter((section) => section.bullets.length > 0);

  return chunks;
}

function fallbackSummary(text: string, language: string): { summary: string; structuredNotes: Array<{ heading: string; bullets: string[] }>; keywords: string[] } {
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

  const summary = sentences.slice(0, 5).join(' ') || 'No summary could be generated from the provided content.';

  return {
    summary,
    structuredNotes: fallbackStructuredNotes(text),
    keywords: fallbackKeywords(text),
  };
}

export async function generateLectureNotes(input: { title: string; content: string; language: string }) {
  const targetLanguageCode = toLanguageCode(input.language);

  if (!openai) {
    const fallback = fallbackSummary(input.content, input.language);
    return translateLectureNotes(fallback, targetLanguageCode);
  }

  const prompt = [
    `You are generating lecture notes for a student.`,
    `Return valid JSON with keys: summary, structuredNotes, keywords.`,
    `The summary must be a polished paragraph in ${input.language}.`,
    `structuredNotes must be an array of sections with heading and bullets written in ${input.language}.`,
    `keywords must be a concise array of important terms in ${input.language}.`,
    `Lecture title: ${input.title}`,
    `Lecture content: ${input.content}`,
  ].join('\n');

  const completion = await openai.chat.completions.create({
    model: modelName,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: 'You create clean educational notes and always respond with valid JSON.',
      },
      {
        role: 'user',
        content: prompt,
      },
    ],
  });

  const content = completion.choices[0]?.message?.content;

  if (!content) {
    throw new Error('The AI provider returned an empty response.');
  }

  const notes = lectureSchema.parse(JSON.parse(content));

  if (isEnglishLanguage(input.language)) {
    return notes;
  }

  return translateLectureNotes(notes, targetLanguageCode);
}

export async function transcribeMedia(filePath: string, mimeType: string): Promise<string> {
  if (!openai) {
    throw new Error('Audio and video transcription require OPENAI_API_KEY in apps/backend/.env.');
  }

  const file = await fs.readFile(filePath);
  const response = await openai.audio.transcriptions.create({
    file: new File([file], 'lecture-input', { type: mimeType }),
    model: 'gpt-4o-mini-transcribe',
  });

  return response.text.trim();
}