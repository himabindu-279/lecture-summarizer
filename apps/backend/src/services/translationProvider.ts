import { translate } from '@vitalets/google-translate-api';

type LectureNotes = {
  summary: string;
  structuredNotes: Array<{ heading: string; bullets: string[] }>;
  keywords: string[];
};

function splitIntoChunks(text: string, maxLength: number): string[] {
  if (text.length <= maxLength) {
    return [text];
  }

  const words = text.split(/\s+/);
  const chunks: string[] = [];
  let current = '';

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;

    if (next.length > maxLength && current) {
      chunks.push(current);
      current = word;
      continue;
    }

    current = next;
  }

  if (current) {
    chunks.push(current);
  }

  return chunks;
}

async function translateViaGoogleEndpoint(text: string, targetLanguageCode: string): Promise<string> {
  const chunks = splitIntoChunks(text, 1200);
  const translatedChunks: string[] = [];

  for (const chunk of chunks) {
    const endpoint =
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(targetLanguageCode)}`
      + `&dt=t&q=${encodeURIComponent(chunk)}`;

    const response = await fetch(endpoint);

    if (!response.ok) {
      throw new Error('Google translate endpoint request failed.');
    }

    const payload = (await response.json()) as unknown;

    if (!Array.isArray(payload) || !Array.isArray(payload[0])) {
      throw new Error('Unexpected translation response format.');
    }

    const segment = (payload[0] as unknown[])
      .map((item) => (Array.isArray(item) ? String(item[0] ?? '') : ''))
      .join('')
      .trim();

    if (!segment) {
      throw new Error('Translation response was empty.');
    }

    translatedChunks.push(segment);
  }

  return translatedChunks.join(' ').trim();
}

async function translateText(text: string, targetLanguageCode: string): Promise<string> {
  if (!text.trim()) {
    return text;
  }

  try {
    const response = await translate(text, { to: targetLanguageCode });
    const result = response.text.trim();

    if (result) {
      return result;
    }
  } catch {
    // Try the HTTP endpoint fallback below.
  }

  return translateViaGoogleEndpoint(text, targetLanguageCode);
}

async function translateList(items: string[], targetLanguageCode: string): Promise<string[]> {
  if (items.length === 0) {
    return items;
  }

  const translated = await Promise.all(items.map((item) => translateText(item, targetLanguageCode)));
  return translated.map((item) => item.trim()).filter(Boolean);
}

export async function translateLectureNotes(
  notes: LectureNotes,
  targetLanguageCode: string,
  options?: { strict?: boolean },
): Promise<LectureNotes> {
  if (targetLanguageCode === 'en') {
    return notes;
  }

  try {
    const [summary, keywords, structuredNotes] = await Promise.all([
      translateText(notes.summary, targetLanguageCode),
      translateList(notes.keywords, targetLanguageCode),
      Promise.all(
        notes.structuredNotes.map(async (section) => ({
          heading: await translateText(section.heading, targetLanguageCode),
          bullets: await translateList(section.bullets, targetLanguageCode),
        })),
      ),
    ]);

    return {
      summary,
      keywords,
      structuredNotes,
    };
  } catch {
    if (options?.strict) {
      throw new Error('Unable to translate output to the selected language. Please retry or choose another language.');
    }

    // Keep original notes when translation service is unavailable.
    return notes;
  }
}
