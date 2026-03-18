import axios from 'axios';
import * as cheerio from 'cheerio';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { transcribeMedia } from './aiProvider.js';

const execFileAsync = promisify(execFile);

function isYoutubeUrl(url: string): boolean {
  return /(youtube\.com|youtu\.be)/i.test(url);
}

function collapseWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function normalizeUrl(value: string): string {
  const trimmed = value.trim();

  if (!trimmed) {
    return '';
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  return `https://${trimmed}`;
}

function ensureHttpUrl(value: string): string {
  const normalized = normalizeUrl(value);

  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('Invalid URL protocol.');
    }
    return parsed.toString();
  } catch {
    throw new Error('Provide a valid lecture URL (for example: https://example.com).');
  }
}

async function fetchYoutubeTranscript(_url: string): Promise<string> {
  // Fallback through Jina AI Reader to extract textual content when direct transcript access is unavailable.
  return fetchViaJinaReader(_url);
}

async function fetchGenericPageText(url: string): Promise<string> {
  try {
    const response = await axios.get<string>(url, {
      timeout: 15_000,
      headers: {
        'User-Agent': 'LectureAI/1.0 (+https://localhost)',
        Accept: 'text/html,application/xhtml+xml',
      },
      validateStatus: (status) => status >= 200 && status < 400,
    });

    const $ = cheerio.load(response.data);
    $('script, style, noscript').remove();

    const text = $('main, article, section, body')
      .first()
      .find('h1, h2, h3, p, li')
      .map((_, element) => $(element).text())
      .get()
      .join(' ');

    const collapsed = collapseWhitespace(text);
    if (collapsed.length >= 60) {
      return collapsed;
    }
  } catch {
    // Fall through to the reader fallback.
  }

  return fetchViaJinaReader(url);
}

async function fetchViaJinaReader(url: string): Promise<string> {
  const readerUrl = `https://r.jina.ai/http://${url.replace(/^https?:\/\//i, '')}`;

  try {
    const response = await axios.get<string>(readerUrl, {
      timeout: 20_000,
      headers: {
        Accept: 'text/plain',
      },
      validateStatus: (status) => status >= 200 && status < 500,
    });

    const content = collapseWhitespace(String(response.data ?? ''));
    if (content.length < 60) {
      throw new Error('Insufficient text extracted from URL.');
    }

    return content;
  } catch {
    throw new Error('Unable to extract content from the provided URL. Try another page or upload a file/text source.');
  }
}

async function readTextFile(filePath: string): Promise<string> {
  const content = await fs.readFile(filePath, 'utf8');
  return collapseWhitespace(content);
}

async function extractAudioFromVideo(filePath: string): Promise<string> {
  const outputPath = `${filePath}.mp3`;

  await execFileAsync('ffmpeg', ['-y', '-i', filePath, '-vn', '-acodec', 'mp3', outputPath]);
  return outputPath;
}

export async function extractLectureText(input: {
  sourceType: 'file' | 'url' | 'text';
  file?: Express.Multer.File;
  url?: string;
  text?: string;
}): Promise<{ text: string; transcript: string; sourceLabel: string }> {
  if (input.sourceType === 'text') {
    const text = collapseWhitespace(input.text ?? '');

    if (!text) {
      throw new Error('Paste lecture text before generating notes.');
    }

    return {
      text,
      transcript: text,
      sourceLabel: 'Pasted lecture text',
    };
  }

  if (input.sourceType === 'url') {
    const rawUrl = input.url?.trim();

    if (!rawUrl) {
      throw new Error('Provide a valid lecture URL.');
    }

    const url = ensureHttpUrl(rawUrl);

    const extractedText = isYoutubeUrl(url) ? await fetchYoutubeTranscript(url) : await fetchGenericPageText(url);

    if (extractedText.length < 60) {
      throw new Error('The provided URL did not contain enough lecture text to summarize.');
    }

    return {
      text: extractedText,
      transcript: extractedText,
      sourceLabel: url,
    };
  }

  if (!input.file) {
    throw new Error('Upload a lecture file before generating notes.');
  }

  const file = input.file;
  const extension = path.extname(file.originalname).toLowerCase();
  const mimeType = file.mimetype.toLowerCase();
  const isTextFile = mimeType.startsWith('text/') || ['.txt', '.md', '.srt', '.vtt'].includes(extension);
  const isAudioFile = mimeType.startsWith('audio/');
  const isVideoFile = mimeType.startsWith('video/');

  if (isTextFile) {
    const text = await readTextFile(file.path);

    if (text.length < 20) {
      throw new Error('The uploaded text file is too short. Please upload a file with more lecture content.');
    }

    return {
      text,
      transcript: text,
      sourceLabel: file.originalname,
    };
  }

  if (isAudioFile) {
    const transcript = await transcribeMedia(file.path, mimeType);
    return {
      text: transcript,
      transcript,
      sourceLabel: file.originalname,
    };
  }

  if (isVideoFile) {
    const audioPath = await extractAudioFromVideo(file.path);

    try {
      const transcript = await transcribeMedia(audioPath, 'audio/mpeg');
      return {
        text: transcript,
        transcript,
        sourceLabel: file.originalname,
      };
    } finally {
      await fs.rm(audioPath, { force: true });
    }
  }

  throw new Error('Unsupported file type. Use audio, video, or text files.');
}