import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import path from 'node:path';
import { promises as fs } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { lectureRouter } from './routes/lecture.js';

const app = express();
const port = Number(process.env.PORT || 8080);
const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
const allowedOrigins = new Set([
  frontendUrl,
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
]);
const currentFilePath = fileURLToPath(import.meta.url);
const uploadPath = path.resolve(path.dirname(currentFilePath), '../uploads');

await fs.mkdir(uploadPath, { recursive: true });

app.use(
  cors({
    origin(origin, callback) {
      // Allow browser clients from known dev origins and non-browser tools without origin.
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error(`Origin ${origin} is not allowed by CORS`));
    },
  }),
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.get('/api/health', (_request, response) => {
  response.json({ ok: true });
});

app.use('/api/lectures', lectureRouter);

app.listen(port, () => {
  console.log(`LectureAI backend running on http://localhost:${port}`);
});