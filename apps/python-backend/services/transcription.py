from __future__ import annotations

from pathlib import Path
from typing import TYPE_CHECKING

from PIL import Image
from pytesseract import pytesseract

if TYPE_CHECKING:
    import whisper as _whisper_type

_whisper_model: "_whisper_type.Whisper | None" = None

_AUDIO_VIDEO_EXTS = {
    ".mp3", ".mp4", ".wav", ".m4a", ".ogg", ".flac",
    ".mkv", ".avi", ".mov", ".webm", ".aac", ".wma",
}
_IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".gif", ".bmp", ".tiff", ".webp"}
_TEXT_EXTS = {".txt", ".md"}


def _get_whisper_model():
    """Return the Whisper model, loading it once on first use."""
    global _whisper_model
    if _whisper_model is None:
        import whisper
        _whisper_model = whisper.load_model("base")
    return _whisper_model


def transcribe(path: str) -> str:
    """Transcribe audio/video files using Whisper, extract text from images via OCR, or read text files directly."""
    file_path = Path(path)
    if not file_path.exists():
        return f"File not found: {path}"

    suffix = file_path.suffix.lower()

    if suffix in _TEXT_EXTS:
        return file_path.read_text(encoding="utf-8", errors="ignore")

    if suffix in _IMAGE_EXTS:
        try:
            text = pytesseract.image_to_string(Image.open(path)).strip()
            return text or f"No text found in {file_path.name}"
        except Exception as exc:
            return f"Error extracting text from {file_path.name}: {exc}"

    if suffix in _AUDIO_VIDEO_EXTS:
        try:
            result = _get_whisper_model().transcribe(path)
            return result.get("text", "").strip()
        except Exception as exc:
            return f"Error transcribing {file_path.name}: {exc}"

    return f"Unsupported file type: {suffix}"