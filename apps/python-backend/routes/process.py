import re
from typing import Optional
from urllib.parse import parse_qs, urlparse

import requests
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from youtube_transcript_api import YouTubeTranscriptApi

from services.file_handler import save_file
from services.notes_generator import generate_notes
from services.pdf_generator import create_pdf
from services.summarizer import summarize
from services.transcription import transcribe

router = APIRouter()


def _extract_text_from_html(html: str) -> str:
    clean = re.sub(r"<script[\\s\\S]*?</script>", " ", html, flags=re.IGNORECASE)
    clean = re.sub(r"<style[\\s\\S]*?</style>", " ", clean, flags=re.IGNORECASE)
    clean = re.sub(r"<[^>]+>", " ", clean)
    return " ".join(clean.split())


def _extract_youtube_id(url: str) -> Optional[str]:
    parsed = urlparse(url)

    if "youtu.be" in parsed.netloc:
        return parsed.path.strip("/") or None

    if "youtube.com" in parsed.netloc:
        query = parse_qs(parsed.query)
        return query.get("v", [None])[0]

    return None


def _extract_text_from_url(url: str) -> str:
    video_id = _extract_youtube_id(url)

    if video_id:
        transcript = YouTubeTranscriptApi.get_transcript(video_id)
        return " ".join(item.get("text", "") for item in transcript).strip()

    response = requests.get(url, timeout=20)
    response.raise_for_status()
    return _extract_text_from_html(response.text)


@router.post("/process")
async def process_file(
    sourceType: str = Form(default="file"),
    lang: str = Form(default="en"),
    file: Optional[UploadFile] = File(default=None),
    url: Optional[str] = Form(default=None),
    text: Optional[str] = Form(default=None),
):
    try:
        if sourceType == "url":
            if not url or not url.strip():
                raise ValueError("Please provide a valid URL.")
            extracted_text = _extract_text_from_url(url.strip())
            source_label = url.strip()
        elif sourceType == "text":
            if not text or not text.strip():
                raise ValueError("Please paste lecture text before submitting.")
            extracted_text = text.strip()
            source_label = "Pasted lecture text"
        else:
            if not file:
                raise ValueError("Please select a file before submitting.")
            # Step 1: Save file
            path = await save_file(file)
            # Step 2: Extract text from media/text file
            extracted_text = transcribe(path)
            source_label = file.filename or "Uploaded file"

        if not extracted_text.strip():
            raise ValueError("No readable content found from the selected source.")

        # Step 3: Summarize
        summary = summarize(extracted_text)

        # Step 4: Generate notes
        notes = generate_notes(summary)

        if lang != "en":
            from services.translator import translate, translate_text

            summary = translate_text(summary, lang)
            notes = translate(notes, lang)

        # Step 5: Generate PDF
        pdf_path = create_pdf(notes)

        return {
            "summary": summary,
            "notes": notes,
            "pdf": pdf_path,
            "sourceLabel": source_label,
            "language": lang,
        }
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
