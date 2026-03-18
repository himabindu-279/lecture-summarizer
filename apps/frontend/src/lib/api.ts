export type SourceType = 'file' | 'url' | 'text';

export type StructuredSection = {
  heading: string;
  bullets: string[];
};

export type LectureResult = {
  id: string;
  title: string;
  sourceLabel: string;
  language: string;
  summary: string;
  structuredNotes: StructuredSection[];
  keywords: string[];
  transcript: string;
  createdAt: string;
  pdfUrl: string;
};

export type HistoryItem = Pick<LectureResult, 'id' | 'title' | 'sourceLabel' | 'createdAt' | 'language'>;

const apiMode = (import.meta.env.VITE_API_MODE ?? 'node').toLowerCase();
const defaultApiBaseUrl = apiMode === 'python' ? 'http://localhost:8081' : 'http://localhost:8080';
const apiBaseUrl = import.meta.env.VITE_API_URL ?? defaultApiBaseUrl;

async function safeFetch(input: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(input, init);
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(`Cannot reach backend at ${apiBaseUrl}. Start the server and try again.`);
    }
    throw error;
  }
}

function toLanguageCode(language: string): string {
  const map: Record<string, string> = {
    english: 'en',
    hindi: 'hi',
    telugu: 'te',
    tamil: 'ta',
    spanish: 'es',
    french: 'fr',
    german: 'de',
    italian: 'it',
    portuguese: 'pt',
    russian: 'ru',
    arabic: 'ar',
    chinese: 'zh-cn',
    japanese: 'ja',
    korean: 'ko',
  };

  return map[language.toLowerCase()] ?? 'en';
}

function normalizeNotes(notes: unknown): string[] {
  if (Array.isArray(notes)) {
    return notes.map((item) => String(item).trim()).filter(Boolean);
  }

  return String(notes ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

export async function processLecture(input: {
  sourceType: SourceType;
  file?: File | null;
  url?: string;
  text?: string;
  title?: string;
  language: string;
}): Promise<LectureResult> {
  if (apiMode === 'python') {
    const formData = new FormData();
    formData.append('sourceType', input.sourceType);

    if (input.file) {
      formData.append('file', input.file);
    }

    if (input.url) {
      formData.append('url', input.url);
    }

    if (input.text) {
      formData.append('text', input.text);
    }

    const lang = toLanguageCode(input.language);
    formData.append('lang', lang);

    const response = await safeFetch(`${apiBaseUrl}/process`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Request failed.' }));
      throw new Error(error.detail ?? 'Request failed.');
    }

    const data = await response.json();
    const bullets = normalizeNotes(data.notes);
    const summary = typeof data.summary === 'string' && data.summary.trim() ? data.summary : bullets.slice(0, 4).join(' ');

    return {
      id: crypto.randomUUID(),
      title: input.title?.trim() || input.file?.name || input.url || 'Lecture Input',
      sourceLabel: input.file?.name || input.url || 'Pasted lecture text',
      language: input.language,
      summary,
      structuredNotes: [
        {
          heading: 'Generated Notes',
          bullets,
        },
      ],
      keywords: bullets.slice(0, 8).map((line) =>
        line
          .replace(/^[-*]\s*/, '')
          .split(/\s+/)
          .slice(0, 2)
          .join(' '),
      ),
      transcript: '',
      createdAt: new Date().toISOString(),
      pdfUrl: String(data.pdf ?? ''),
    };
  }

  const formData = new FormData();
  formData.append('sourceType', input.sourceType);
  formData.append('language', input.language);

  if (input.title) {
    formData.append('title', input.title);
  }

  if (input.url) {
    formData.append('url', input.url);
  }

  if (input.text) {
    formData.append('text', input.text);
  }

  if (input.file) {
    formData.append('file', input.file);
  }

  const response = await safeFetch(`${apiBaseUrl}/api/lectures/process`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed.' }));
    throw new Error(error.message ?? 'Request failed.');
  }

  return response.json();
}

export async function fetchHistory(): Promise<HistoryItem[]> {
  if (apiMode === 'python') {
    return [];
  }

  const response = await safeFetch(`${apiBaseUrl}/api/lectures/history`);

  if (!response.ok) {
    throw new Error('Unable to load history.');
  }

  return response.json();
}

export async function fetchLecture(id: string): Promise<LectureResult> {
  if (apiMode === 'python') {
    throw new Error('Lecture history/details endpoint is not enabled for Python mode.');
  }

  const response = await safeFetch(`${apiBaseUrl}/api/lectures/${id}`);

  if (!response.ok) {
    throw new Error('Unable to load lecture details.');
  }

  return response.json();
}

export function downloadPdf(url: string): void {
  if (!url) {
    return;
  }

  const target = /^https?:\/\//i.test(url) ? url : `${apiBaseUrl}/${url.replace(/^\/+/, '')}`;
  window.open(target, '_blank', 'noopener,noreferrer');
}