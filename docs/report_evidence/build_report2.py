"""Build Report 2 (concise edition) as Markdown and a formatted Word document."""

from __future__ import annotations

import re
from pathlib import Path

from docx import Document
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Cm, Pt, RGBColor

import build_report as base

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs"
SOURCE = DOCS / "report_evidence" / "report2_source.md"
OUT_MD = DOCS / "CardioCare_Academic_Project_Report_2.md"
OUT_DOCX = DOCS / "CardioCare_Academic_Project_Report_2.docx"


def static_toc(headings: list[tuple[int, str]]) -> str:
    lines = []
    for level, title in headings:
        if level != 1:
            continue
        if title.strip().upper() in base.FRONT_TITLES:
            continue
        lines.append(f"- **{title}**")
    return "\n".join(lines)


def assemble() -> str:
    text = SOURCE.read_text(encoding="utf-8-sig")
    text, order = base.resolve_citations(text)
    text = base.replace_region(text, "<!-- REFERENCES:START -->", "<!-- REFERENCES:END -->", base.reference_block(order))
    headings, figures, tables = base.heading_entries(text)
    text = base.replace_region(text, "<!-- TOC:START -->", "<!-- TOC:END -->", static_toc(headings))
    text = base.replace_region(text, "<!-- LOF:START -->", "<!-- LOF:END -->", base.build_static_list(figures))
    text = base.replace_region(text, "<!-- LOT:START -->", "<!-- LOT:END -->", base.build_static_list(tables))
    OUT_MD.write_text(text, encoding="utf-8")
    print(f"Citations: {len(order)}")
    return text


def blacken(doc: Document):
    for style in doc.styles:
        try:
            style.font.color.rgb = RGBColor(0, 0, 0)
        except Exception:
            pass
    for section in doc.sections:
        for paragraph in list(section.header.paragraphs) + list(section.footer.paragraphs):
            for run in paragraph.runs:
                run.font.color.rgb = RGBColor(0, 0, 0)
    for paragraph in doc.paragraphs:
        for run in paragraph.runs:
            run.font.color.rgb = RGBColor(0, 0, 0)


def build(markdown: str):
    doc = Document()
    base.configure_document(doc)

    # Report 2 header and fully black typography.
    section = doc.sections[0]
    header = section.header
    hp = header.paragraphs[0]
    for run in hp.runs:
        base.set_run_font(run, size=9, color=(0, 0, 0))
    hp.text = "CardioCare Abridged Report"
    hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    for run in hp.runs:
        base.set_run_font(run, size=9, color=(0, 0, 0))
    base.paragraph_border(hp)

    for style_name, size in [("Heading 1", 14), ("Heading 2", 12.5), ("Heading 3", 12)]:
        style = doc.styles[style_name]
        style.font.size = Pt(size)
        style.font.color.rgb = RGBColor(0, 0, 0)
        style.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT

    doc.styles["Normal"].font.color.rgb = RGBColor(0, 0, 0)

    lines = markdown.splitlines()
    index = 0
    in_refs = False

    while index < len(lines):
        raw = lines[index]
        stripped = raw.strip()
        if not stripped:
            index += 1
            continue

        if stripped.startswith("<!-- TITLEPAGE:START"):
            index += 1
            title_lines = []
            while index < len(lines) and "TITLEPAGE:END" not in lines[index]:
                title_lines.append(lines[index])
                index += 1
            base.render_title_page(doc, title_lines)
            index += 1
            continue

        if stripped.startswith("<!-- TOC:START"):
            while index < len(lines) and "TOC:END" not in lines[index]:
                index += 1
            p = doc.add_paragraph()
            p.paragraph_format.space_after = Pt(4)
            base.add_field(p, r'TOC \o "1-1" \h \z \u', "Right-click and select Update Field to build the table of contents.")
            index += 1
            continue

        if stripped.startswith("<!-- LOF:START"):
            while index < len(lines) and "LOF:END" not in lines[index]:
                index += 1
            p = doc.add_paragraph()
            base.add_field(p, r'TOC \h \z \t "Figure Caption,1"', "Right-click and select Update Field to build the list of figures.")
            index += 1
            continue

        if stripped.startswith("<!-- LOT:START"):
            while index < len(lines) and "LOT:END" not in lines[index]:
                index += 1
            p = doc.add_paragraph()
            base.add_field(p, r'TOC \h \z \t "Table Caption,1"', "Right-click and select Update Field to build the list of tables.")
            index += 1
            continue

        if stripped.startswith("<!-- REFERENCES:START"):
            in_refs = True
            index += 1
            continue
        if stripped.startswith("<!-- REFERENCES:END"):
            in_refs = False
            index += 1
            continue
        if in_refs:
            p = doc.add_paragraph(style="Reference Entry")
            base.add_runs(p, stripped, size=12)
            index += 1
            continue

        if stripped == "<!-- PAGEBREAK -->":
            doc.add_page_break()
            index += 1
            continue
        if stripped.startswith("<!--"):
            index += 1
            continue

        if stripped.startswith("!["):
            match = re.match(r"^!\[(.*?)\]\((.*?)\)", stripped)
            if match:
                base.add_image(doc, match.group(1), match.group(2))
            index += 1
            continue

        if stripped.startswith("# "):
            base.add_heading(doc, 1, stripped[2:].strip())
            index += 1
            continue
        if stripped.startswith("## "):
            base.add_heading(doc, 2, stripped[3:].strip())
            index += 1
            continue
        if stripped.startswith("### "):
            base.add_heading(doc, 3, stripped[4:].strip())
            index += 1
            continue

        if stripped.startswith("|"):
            table_lines = []
            while index < len(lines) and lines[index].strip().startswith("|"):
                table_lines.append(lines[index].strip())
                index += 1
            rows = []
            for position, line in enumerate(table_lines):
                cells = base.split_row(line)
                if position == 1 and all(re.fullmatch(r":?-{3,}:?", cell) for cell in cells):
                    continue
                rows.append(cells)
            base.add_table(doc, rows)
            continue

        if re.match(r"^\*Table \d+\.", stripped):
            base.add_caption(doc, stripped, "Table")
            index += 1
            continue
        if re.match(r"^\*Figure \d+\.", stripped):
            base.add_caption(doc, stripped, "Figure")
            index += 1
            continue

        if stripped.startswith("- "):
            base.add_bullet(doc, stripped[2:].strip())
            index += 1
            continue

        numbered = re.match(r"^(\d+)\.\s+(.*)$", stripped)
        if numbered:
            base.add_numbered(doc, numbered.group(1), numbered.group(2))
            index += 1
            continue

        # Paragraph: collect until a blank line or a new block.
        paragraph_lines = [stripped]
        index += 1
        while index < len(lines):
            candidate = lines[index].strip()
            if not candidate or base.is_special(candidate):
                break
            paragraph_lines.append(candidate)
            index += 1
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        p.paragraph_format.line_spacing = 1.5
        p.paragraph_format.space_after = Pt(6)
        base.add_runs(p, " ".join(paragraph_lines), size=12)

    blacken(doc)
    doc.core_properties.title = "CardioCare: Machine Learning-Based Heart Disease Prediction System — Report 2"
    doc.core_properties.author = "[STUDENT FULL NAME]"
    doc.core_properties.subject = "Abridged academic project report"
    doc.save(OUT_DOCX)


def main():
    markdown = assemble()
    build(markdown)
    text = "\n".join(p.text for p in Document(OUT_DOCX).paragraphs)
    for table in Document(OUT_DOCX).tables:
        for row in table.rows:
            for cell in row.cells:
                text += "\n" + cell.text
    words = len(re.findall(r"\b\w+\b", text))
    print(f"Word: {OUT_DOCX} ({OUT_DOCX.stat().st_size / 1024:.1f} KB)")
    print(f"Words (paragraphs + tables): {words}")


if __name__ == "__main__":
    main()
