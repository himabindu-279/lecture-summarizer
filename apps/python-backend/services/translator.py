from typing import List

from deep_translator import GoogleTranslator


def _get_target_lang(lang: str) -> str:
    """Map language name to language code."""
    lang_map = {
        "en": "en",
        "hi": "hi",
        "te": "te",
        "ta": "ta",
        "spanish": "es",
        "es": "es",
        "french": "fr",
        "fr": "fr",
        "german": "de",
        "de": "de",
        "english": "en",
        "hindi": "hi",
        "telugu": "te",
        "tamil": "ta",
    }
    return lang_map.get(lang.lower(), "en")


def translate_text(text: str, target_lang: str) -> str:
    """Translate a single text using GoogleTranslator with auto source detection."""
    resolved_lang = _get_target_lang(target_lang)

    try:
        return GoogleTranslator(source="auto", target=resolved_lang).translate(text)
    except Exception:
        return text


def translate(notes: List[str], lang: str) -> List[str]:
    """Translate a list of notes to target language."""
    if lang.lower() == "en" or lang == "english":
        return notes

    target_lang = _get_target_lang(lang)

    translated_notes = []
    for note in notes:
        translated = translate_text(note, target_lang)
        translated_notes.append(translated)

    return translated_notes