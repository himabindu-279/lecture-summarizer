from pathlib import Path
from uuid import uuid4

from fastapi import UploadFile

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


async def save_file(file: UploadFile) -> str:
    suffix = Path(file.filename or "upload.bin").suffix
    filename = f"{uuid4().hex}{suffix}"
    target = UPLOAD_DIR / filename

    content = await file.read()
    target.write_bytes(content)

    return str(target)