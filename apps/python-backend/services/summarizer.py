def summarize(text: str) -> str:
    compact = " ".join(text.split())

    if not compact:
        return "No content available for summarization."

    # Lightweight fallback summarization until AI provider integration is plugged in.
    return compact[:700] + ("..." if len(compact) > 700 else "")