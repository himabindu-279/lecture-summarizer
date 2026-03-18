import { Router } from 'express';
import multer from 'multer';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getLectureHistory, getLectureRecord, processLecture, renderLecturePdf } from '../services/lecturePipeline.js';

const currentFilePath = fileURLToPath(import.meta.url);
const uploadDirectory = path.resolve(path.dirname(currentFilePath), '../../uploads');

const upload = multer({
  dest: uploadDirectory,
  limits: {
    fileSize: 250 * 1024 * 1024,
  },
});

export const lectureRouter = Router();

lectureRouter.get('/history', (_request, response) => {
  response.json(getLectureHistory());
});

lectureRouter.get('/:id', (request, response) => {
  const lecture = getLectureRecord(request.params.id);

  if (!lecture) {
    response.status(404).json({ message: 'Lecture not found.' });
    return;
  }

  response.json({
    ...lecture,
    pdfUrl: `/api/lectures/${lecture.id}/pdf`,
  });
});

lectureRouter.post('/process', upload.single('file'), async (request, response) => {
  try {
    const lecture = await processLecture({
      sourceType: request.body.sourceType,
      file: request.file ?? undefined,
      url: request.body.url,
      text: request.body.text,
      title: request.body.title,
      language: request.body.language,
    });

    response.json({
      ...lecture,
      pdfUrl: `/api/lectures/${lecture.id}/pdf`,
    });
  } catch (error) {
    response.status(400).json({
      message: error instanceof Error ? error.message : 'Unable to process lecture.',
    });
  } finally {
    if (request.file?.path) {
      await fs.rm(request.file.path, { force: true });
    }
  }
});

lectureRouter.get('/:id/pdf', async (request, response) => {
  const lecture = getLectureRecord(request.params.id);

  if (!lecture) {
    response.status(404).json({ message: 'Lecture not found.' });
    return;
  }

  const pdf = await renderLecturePdf(lecture);
  response.setHeader('Content-Type', 'application/pdf');
  response.setHeader('Content-Disposition', `attachment; filename="${lecture.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.pdf"`);
  response.send(pdf);
});