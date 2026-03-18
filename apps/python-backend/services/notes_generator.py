def generate_notes(summary: str) -> list[str]:
    sentences = [chunk.strip() for chunk in summary.split(".") if chunk.strip()]

    if not sentences:
        return ["No notes could be generated."]

    return [f"- {sentence}." for sentence in sentences[:8]]