# LectureAI Python Backend

FastAPI-based backend for lecture processing and AI-powered note generation.

## Setup

### 1. Create a virtual environment

```bash
python -m venv venv
```

### 2. Activate the virtual environment

**Windows:**
```bash
venv\Scripts\activate
```

**macOS/Linux:**
```bash
source venv/bin/activate
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Create .env file

Copy `.env.example` to `.env` and add your OpenAI API key:

```bash
copy .env.example .env
```

Edit `.env` and add:
```
OPENAI_API_KEY=your_key_here
```

### 5. Run the server

```bash
python main.py
```

The server will start on `http://localhost:8081`

## API Endpoints

- `GET /api/health` - Health check
- `POST /api/process` - Process lecture (file, URL, or text)
- `GET /api/history` - Get recent summaries
- `GET /api/{lecture_id}` - Get lecture details
- `GET /api/{lecture_id}/pdf` - Download PDF

## Environment Variables

- `OPENAI_API_KEY` - Your OpenAI API key
- `OPENAI_MODEL` - Model to use (default: gpt-4-mini)
- `PORT` - Server port (default: 8081)
- `FRONTEND_URL` - Frontend URL for CORS (default: http://localhost:5173)
