# LectureAI

LectureAI is a full-stack lecture notes generator that accepts video, audio, text files, raw text, and URLs, then produces AI-generated summaries, structured study notes, keywords, and downloadable PDF exports in the user's selected language.

## Stack

- Frontend: React, TypeScript, Vite
- Backend (Node.js): Express, TypeScript
- Backend (Python): FastAPI, Uvicorn
- AI: OpenAI-compatible summarization and transcription integration with local fallback summarization for text and URL sources
- PDF export: PDFKit (Node.js) or ReportLab (Python)

## Features

- Upload lecture content from file, URL, or pasted text
- Supports text, audio, and video workflows
- Generates:
  - concise summary
  - structured bullet-point notes
  - keyword list
  - transcript preview when available
- Multi-language output driven by the selected language
- PDF download for generated notes
- Recent summaries history from the backend
- UI modeled after the provided reference screens

## Project Structure

- apps/frontend: React client
- apps/backend: Express API

## Setup

### Option 1: Node.js Backend (Express)

1. Install dependencies:

```bash
npm install
```

2. Create the backend environment file:

```bash
copy apps\\backend\\.env.example apps\\backend\\.env
```

3. Add your API key to apps/backend/.env:

```env
OPENAI_API_KEY=your_key_here
OPENAI_MODEL=gpt-4.1-mini
PORT=8080
FRONTEND_URL=http://localhost:5173
```

4. Start the app:

```bash
npm run dev
```

### Option 2: Python Backend (FastAPI)

1. Navigate to the Python backend:

```bash
cd apps/python-backend
```

2. Create a virtual environment:

```bash
python -m venv venv
```

3. Activate the environment:

**Windows:**
```bash
venv\Scripts\activate
```

**macOS/Linux:**
```bash
source venv/bin/activate
```

4. Install dependencies:

```bash
pip install -r requirements.txt
```

5. Create .env file:

```bash
copy .env.example .env
```

6. Add your API key and run:

```bash
python main.py
```

The Python backend runs on port 8081.

## Notes

- Text and URL inputs work without an API key using a lightweight local fallback summarizer.
- Audio and video transcription require an OpenAI API key.
- Video transcription also requires ffmpeg so the backend can extract an audio track first.

## API Endpoints

### Node.js Backend (Port 8080)
- POST /api/lectures/process
- GET /api/lectures/history
- GET /api/lectures/:id
- GET /api/lectures/:id/pdf

### Python Backend (Port 8081)
- GET /api/health
- POST /api/process
- GET /api/history
- GET /api/{lecture_id}
- GET /api/{lecture_id}/pdf

## Build

```bash
npm run build
```