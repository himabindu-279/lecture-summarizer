import { randomUUID } from 'node:crypto';
import PDFDocument from 'pdfkit';
import { generateLectureNotes } from './aiProvider.js';
import { extractLectureText } from './extractText.js';
import { deriveLectureTitle, normalizeLanguage } from '../utils/language.js';

type LectureRecord = {
  id: string;
  title: string;
  sourceLabel: string;
  language: string;
  summary: string;
  structuredNotes: Array<{ heading: string; bullets: string[] }>;
  keywords: string[];
  transcript: string;
  createdAt: string;
};

const lectureStore = new Map<string, LectureRecord>();

export async function processLecture(input: {
  sourceType: 'file' | 'url' | 'text';
  file?: Express.Multer.File;
  url?: string;
  text?: string;
  title?: string;
  language?: string;
}): Promise<LectureRecord> {
  const language = normalizeLanguage(input.language);
  const extracted = await extractLectureText({
    sourceType: input.sourceType,
    file: input.file,
    url: input.url,
    text: input.text,
  });

  const title = deriveLectureTitle({
    title: input.title,
    sourceLabel: extracted.sourceLabel,
  });

  const notes = await generateLectureNotes({
    title,
    content: extracted.text,
    language,
  });

  const record: LectureRecord = {
    id: randomUUID(),
    title,
    sourceLabel: extracted.sourceLabel,
    language,
    summary: notes.summary,
    structuredNotes: notes.structuredNotes,
    keywords: notes.keywords,
    transcript: extracted.transcript,
    createdAt: new Date().toISOString(),
  };

  lectureStore.set(record.id, record);
  return record;
}

export function getLectureHistory() {
  return [...lectureStore.values()]
    .sort((first, second) => new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime())
    .slice(0, 8)
    .map((item) => ({
      id: item.id,
      title: item.title,
      sourceLabel: item.sourceLabel,
      createdAt: item.createdAt,
      language: item.language,
    }));
}

export function getLectureRecord(id: string): LectureRecord | undefined {
  return lectureStore.get(id);
}

export async function renderLecturePdf(record: LectureRecord): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    const doc = new PDFDocument({ margin: 48 });

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(24).text(record.title);
    doc.moveDown(0.4);
    doc.fontSize(11).fillColor('#5b6680').text(`Language: ${record.language}`);
    doc.text(`Source: ${record.sourceLabel}`);
    doc.text(`Generated: ${new Date(record.createdAt).toLocaleString()}`);

    doc.moveDown(1.2);
    doc.fillColor('#172033').fontSize(18).text('Lecture Summary');
    doc.moveDown(0.4);
    doc.fontSize(12).text(record.summary, {
      lineGap: 4,
    });

    doc.moveDown(1.2);
    doc.fontSize(18).text('Structured Notes');
    doc.moveDown(0.4);

    for (const section of record.structuredNotes) {
      doc.fontSize(14).text(section.heading);
      doc.moveDown(0.2);

      for (const bullet of section.bullets) {
        doc.fontSize(11).text(`• ${bullet}`, {
          indent: 12,
          lineGap: 3,
        });
      }

      doc.moveDown(0.7);
    }

    doc.fontSize(18).text('Keywords');
    doc.moveDown(0.4);
    doc.fontSize(11).text(record.keywords.join(', '));
    doc.end();
  });
}