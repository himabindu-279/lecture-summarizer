from pathlib import Path
from uuid import uuid4

from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

PDF_DIR = Path("generated")
PDF_DIR.mkdir(parents=True, exist_ok=True)


def create_pdf(notes: list[str]) -> str:
    filename = f"notes_{uuid4().hex}.pdf"
    target = PDF_DIR / filename

    pdf = canvas.Canvas(str(target), pagesize=A4)
    width, height = A4
    y = height - 50

    pdf.setFont("Helvetica-Bold", 16)
    pdf.drawString(50, y, "Lecture Notes")
    y -= 30
    pdf.setFont("Helvetica", 11)

    for note in notes:
        if y < 60:
            pdf.showPage()
            y = height - 50
            pdf.setFont("Helvetica", 11)
        pdf.drawString(50, y, note)
        y -= 18

    pdf.save()
    return f"/generated/{filename}"