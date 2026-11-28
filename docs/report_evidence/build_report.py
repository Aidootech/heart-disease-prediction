"""Assemble the CardioCare academic report and build the formatted Word document.

Usage:
    python docs/report_evidence/build_report.py
"""

from __future__ import annotations

import html
import json
import re
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs"
PARTS = DOCS / "report_evidence" / "parts"
OUT_MD = DOCS / "CardioCare_Academic_Project_Report.md"
OUT_DOCX = DOCS / "CardioCare_Academic_Project_Report.docx"
FIGURES = DOCS / "figures"
REFERENCES = json.loads((DOCS / "report_evidence" / "references.json").read_text(encoding="utf-8"))

PART_FILES = [
    "00_front.md",
    "01_ch1.md",
    "02_ch2.md",
    "03_ch3.md",
    "04_ch4.md",
    "05_ch5.md",
    "06_ch6.md",
]

BODY_FONT = "Times New Roman"
MONO_FONT = "Consolas"

FRONT_TITLES = {
    "DECLARATION",
    "DEDICATION",
    "ACKNOWLEDGEMENT",
    "ABSTRACT",
    "TABLE OF CONTENTS",
    "LIST OF FIGURES",
    "LIST OF TABLES",
    "LIST OF ABBREVIATIONS",
}


# ---------------------------------------------------------------------------
# Markdown assembly and citation resolution
# ---------------------------------------------------------------------------
def read_parts() -> str:
    chunks = []
    for name in PART_FILES:
        text = (PARTS / name).read_text(encoding="utf-8").strip()
        chunks.append(text)
    return "\n\n".join(chunks) + "\n"


def resolve_citations(text: str) -> tuple[str, list[str]]:
    order: list[str] = []
    pattern = re.compile(r"\[@([A-Za-z0-9_-]+)\]")

    def replace(match: re.Match[str]) -> str:
        key = match.group(1)
        if key not in REFERENCES:
            raise KeyError(f"Citation key not found in references.json: {key}")
        if key not in order:
            order.append(key)
        return f"[{order.index(key) + 1}]"

    return pattern.sub(replace, text), order


def reference_block(order: list[str]) -> str:
    lines = []
    for index, key in enumerate(order, start=1):
        lines.append(f"[{index}] {REFERENCES[key]}")
    return "\n\n".join(lines)


def replace_region(text: str, start: str, end: str, body: str) -> str:
    pattern = re.compile(re.escape(start) + r".*?" + re.escape(end), re.S)
    if not pattern.search(text):
        raise ValueError(f"Region not found: {start} ... {end}")
    return pattern.sub(start + "\n" + body + "\n" + end, text, count=1)


def heading_entries(text: str) -> tuple[list[tuple[int, str]], list[str], list[str]]:
    headings: list[tuple[int, str]] = []
    figures: list[str] = []
    tables: list[str] = []
    for line in text.splitlines():
        if line.startswith("# "):
            headings.append((1, line[2:].strip()))
        elif line.startswith("## "):
            headings.append((2, line[3:].strip()))
        match = re.match(r"^\*(Figure \d+\..+?)\*$", line.strip())
        if match:
            figures.append(match.group(1))
        match = re.match(r"^\*(Table \d+\..+?)\*$", line.strip())
        if match:
            tables.append(match.group(1))
    return headings, figures, tables


def build_static_toc(headings: list[tuple[int, str]]) -> str:
    lines: list[str] = []
    include = False
    for level, title in headings:
        if level == 1:
            include = title.upper().startswith("CHAPTER") or title.upper() == "REFERENCES"
            if include:
                lines.append(f"- **{title}**")
        elif level == 2 and include:
            lines.append(f"  - {title}")
    return "\n".join(lines)


def build_static_list(entries: list[str]) -> str:
    lines = []
    for entry in entries:
        label, _, rest = entry.partition(". ")
        lines.append(f"- **{label}.** {rest}")
    return "\n".join(lines)


def assemble() -> tuple[str, list[str]]:
    text = read_parts()
    text, order = resolve_citations(text)
    text = replace_region(text, "<!-- REFERENCES:START -->", "<!-- REFERENCES:END -->", reference_block(order))
    headings, figures, tables = heading_entries(text)
    text = replace_region(text, "<!-- TOC:START -->", "<!-- TOC:END -->", build_static_toc(headings))
    text = replace_region(text, "<!-- LOF:START -->", "<!-- LOF:END -->", build_static_list(figures))
    text = replace_region(text, "<!-- LOT:START -->", "<!-- LOT:END -->", build_static_list(tables))
    OUT_MD.write_text(text, encoding="utf-8")
    return text, order


# ---------------------------------------------------------------------------
# Word helpers
# ---------------------------------------------------------------------------
def set_run_font(run, name=BODY_FONT, size=None, bold=None, italic=None, color=None):
    run.font.name = name
    rpr = run._element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.append(rfonts)
    for attr in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
        rfonts.set(qn(attr), name)
    if size is not None:
        run.font.size = Pt(size)
    if bold is not None:
        run.bold = bold
    if italic is not None:
        run.italic = italic
    if color is not None:
        run.font.color.rgb = RGBColor(*color)


def shade(element_pr, fill):
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill)
    element_pr.append(shd)


def add_field(paragraph, instruction: str, placeholder: str):
    run = paragraph.add_run()
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = instruction
    separate = OxmlElement("w:fldChar")
    separate.set(qn("w:fldCharType"), "separate")
    text = OxmlElement("w:t")
    text.text = placeholder
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    run._r.append(begin)
    run._r.append(instr)
    run._r.append(separate)
    run._r.append(text)
    run._r.append(end)
    set_run_font(run, size=9, color=(90, 90, 90))


def add_page_number(paragraph):
    run = paragraph.add_run()
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = " PAGE "
    separate = OxmlElement("w:fldChar")
    separate.set(qn("w:fldCharType"), "separate")
    text = OxmlElement("w:t")
    text.text = "1"
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    run._r.append(begin)
    run._r.append(instr)
    run._r.append(separate)
    run._r.append(text)
    run._r.append(end)
    set_run_font(run, size=9, color=(90, 90, 90))


def paragraph_border(paragraph, edge="bottom", size=6, color="B8C4CC"):
    ppr = paragraph._p.get_or_add_pPr()
    pbdr = ppr.find(qn("w:pBdr"))
    if pbdr is None:
        pbdr = OxmlElement("w:pBdr")
        ppr.append(pbdr)
    border = OxmlElement(f"w:{edge}")
    border.set(qn("w:val"), "single")
    border.set(qn("w:sz"), str(size))
    border.set(qn("w:space"), "4")
    border.set(qn("w:color"), color)
    pbdr.append(border)


def add_runs(paragraph, text: str, size=None, bold_all=False, italic_all=False, align=None):
    text = html.unescape(text)
    parts = re.split(r"(\*\*|`|\*)", text)
    bold = False
    italic = False
    code = False
    for part in parts:
        if part == "**":
            bold = not bold
            continue
        if part == "`":
            code = not code
            continue
        if part == "*":
            italic = not italic
            continue
        if not part:
            continue
        run = paragraph.add_run(part)
        if code:
            set_run_font(run, MONO_FONT, size=(size - 1 if size else 9.5), bold=bold or bold_all, italic=italic or italic_all)
        else:
            set_run_font(run, BODY_FONT, size=size, bold=bold or bold_all, italic=italic or italic_all)
    if align is not None:
        paragraph.alignment = align


def style_paragraph(paragraph, style=None, space_before=0, space_after=6, line=1.5, keep_next=False, align=None):
    if style:
        paragraph.style = style
    pf = paragraph.paragraph_format
    pf.space_before = Pt(space_before)
    pf.space_after = Pt(space_after)
    if line is not None:
        pf.line_spacing = line
    pf.keep_with_next = keep_next
    pf.widow_control = True
    if align is not None:
        paragraph.alignment = align


# ---------------------------------------------------------------------------
# Document construction
# ---------------------------------------------------------------------------
def configure_document(doc: Document):
    section = doc.sections[0]
    section.page_width = Cm(21.0)
    section.page_height = Cm(29.7)
    section.top_margin = Cm(2.54)
    section.bottom_margin = Cm(2.54)
    section.left_margin = Cm(2.54)
    section.right_margin = Cm(2.54)
    section.header_distance = Cm(1.25)
    section.footer_distance = Cm(1.25)
    section.gutter = Cm(0)
    section.different_first_page_header_footer = True

    styles = doc.styles

    normal = styles["Normal"]
    normal.font.name = BODY_FONT
    normal.font.size = Pt(12)
    normal.element.rPr.rFonts.set(qn("w:eastAsia"), BODY_FONT)
    normal.paragraph_format.line_spacing = 1.5
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
    normal.paragraph_format.widow_control = True

    heading_specs = {
        "Heading 1": (15, True, False, 0, 14),
        "Heading 2": (13, True, False, 16, 6),
        "Heading 3": (12, True, True, 12, 4),
    }
    for name, (size, bold, italic, before, after) in heading_specs.items():
        style = styles[name]
        style.font.name = BODY_FONT
        style.font.size = Pt(size)
        style.font.bold = bold
        style.font.italic = italic
        style.font.color.rgb = RGBColor(0x11, 0x1B, 0x24)
        style.element.rPr.rFonts.set(qn("w:eastAsia"), BODY_FONT)
        style.paragraph_format.space_before = Pt(before)
        style.paragraph_format.space_after = Pt(after)
        style.paragraph_format.keep_with_next = True
        style.paragraph_format.line_spacing = 1.15
        style.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT

    if "Front Matter Heading" not in styles:
        front = styles.add_style("Front Matter Heading", WD_STYLE_TYPE.PARAGRAPH)
        front.base_style = styles["Normal"]
        front.font.name = BODY_FONT
        front.font.size = Pt(15)
        front.font.bold = True
        front.font.color.rgb = RGBColor(0x11, 0x1B, 0x24)
        front.paragraph_format.space_before = Pt(0)
        front.paragraph_format.space_after = Pt(14)
        front.paragraph_format.keep_with_next = True
        front.paragraph_format.line_spacing = 1.15
        front.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT

    if "Figure Caption" not in styles:
        cap = styles.add_style("Figure Caption", WD_STYLE_TYPE.PARAGRAPH)
        cap.base_style = styles["Normal"]
        cap.font.name = BODY_FONT
        cap.font.size = Pt(10)
        cap.font.italic = False
        cap.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
        cap.paragraph_format.space_before = Pt(4)
        cap.paragraph_format.space_after = Pt(14)
        cap.paragraph_format.line_spacing = 1.0
        cap.paragraph_format.keep_with_next = False

    if "Table Caption" not in styles:
        cap = styles.add_style("Table Caption", WD_STYLE_TYPE.PARAGRAPH)
        cap.base_style = styles["Normal"]
        cap.font.name = BODY_FONT
        cap.font.size = Pt(10)
        cap.font.italic = False
        cap.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
        cap.paragraph_format.space_before = Pt(12)
        cap.paragraph_format.space_after = Pt(4)
        cap.paragraph_format.line_spacing = 1.0
        cap.paragraph_format.keep_with_next = True

    toc_specs = {
        "toc 1": (12, True, 8, 4, 0.0),
        "toc 2": (11.5, False, 2, 2, 0.6),
    }
    for name, (size, bold, before, after, indent) in toc_specs.items():
        try:
            style = styles[name]
        except KeyError:
            continue
        style.font.name = BODY_FONT
        style.font.size = Pt(size)
        style.font.bold = bold
        style.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
        style.paragraph_format.space_before = Pt(before)
        style.paragraph_format.space_after = Pt(after)
        style.paragraph_format.line_spacing = 1.15
        style.paragraph_format.left_indent = Cm(indent)

    if "Reference Entry" not in styles:
        ref = styles.add_style("Reference Entry", WD_STYLE_TYPE.PARAGRAPH)
        ref.base_style = styles["Normal"]
        ref.font.name = BODY_FONT
        ref.font.size = Pt(11)
        ref.paragraph_format.left_indent = Cm(0.75)
        ref.paragraph_format.first_line_indent = Cm(-0.75)
        ref.paragraph_format.space_after = Pt(4)
        ref.paragraph_format.line_spacing = 1.0
        ref.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT

    if "Source Code" not in styles:
        code = styles.add_style("Source Code", WD_STYLE_TYPE.PARAGRAPH)
        code.base_style = styles["Normal"]
        code.font.name = MONO_FONT
        code.font.size = Pt(9.5)
        code.paragraph_format.left_indent = Cm(0.5)
        code.paragraph_format.right_indent = Cm(0.3)
        code.paragraph_format.space_before = Pt(2)
        code.paragraph_format.space_after = Pt(2)
        code.paragraph_format.line_spacing = 1.0
        code.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT

    # Header and footer
    header = section.header
    header.is_linked_to_previous = False
    hp = header.paragraphs[0]
    hp.text = "CardioCare Academic Project Report"
    hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    for run in hp.runs:
        set_run_font(run, size=9, color=(110, 118, 126))
    paragraph_border(hp)

    footer = section.footer
    footer.is_linked_to_previous = False
    fp = footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    add_page_number(fp)

    # First page header/footer are deliberately empty.
    section.first_page_header.is_linked_to_previous = False
    section.first_page_footer.is_linked_to_previous = False

    # Ask Word to refresh the TOC, lists and page fields when the file opens.
    settings = doc.settings.element
    update = OxmlElement("w:updateFields")
    update.set(qn("w:val"), "true")
    settings.append(update)


def render_title_page(doc: Document, lines: list[str]):
    first = True
    for raw in lines:
        line = raw.strip()
        if not line:
            continue
        if line.startswith("# "):
            text = line[2:].strip()
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.paragraph_format.space_before = Pt(110)
            p.paragraph_format.space_after = Pt(18)
            p.paragraph_format.line_spacing = 1.15
            add_runs(p, text, size=20, bold_all=True, align=WD_ALIGN_PARAGRAPH.CENTER)
        else:
            bold = line.startswith("**") and line.endswith("**")
            text = line[2:-2] if bold else line
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.paragraph_format.space_before = Pt(16 if text.startswith("[INSTITUTION") else 4)
            p.paragraph_format.space_after = Pt(4)
            p.paragraph_format.line_spacing = 1.15
            add_runs(p, text, size=12, bold_all=bold, align=WD_ALIGN_PARAGRAPH.CENTER)
        first = False


def add_heading(doc: Document, level: int, text: str):
    if level == 1 and text.strip().upper() in FRONT_TITLES:
        p = doc.add_paragraph(style="Front Matter Heading")
        add_runs(p, text, size=15, bold_all=True)
    else:
        p = doc.add_paragraph(style=f"Heading {level}")
        add_runs(p, text, size={1: 15, 2: 13, 3: 12}[level], bold_all=True, italic_all=(level == 3))
    p.paragraph_format.keep_with_next = True
    return p


def add_caption(doc: Document, text: str, kind: str):
    text = html.unescape(text.strip().strip("*"))
    style = "Figure Caption" if kind == "Figure" else "Table Caption"
    p = doc.add_paragraph(style=style)
    p.paragraph_format.keep_with_next = (kind == "Table")
    match = re.match(r"^(Figure \d+\.|Table \d+\.)\s*(.*)$", text)
    if match:
        label, rest = match.groups()
        run = p.add_run(label)
        set_run_font(run, size=10, bold=True)
        if rest:
            run = p.add_run(" " + rest)
            set_run_font(run, size=10)
    else:
        add_runs(p, text, size=10)


def add_image(doc: Document, alt: str, rel_path: str):
    path = (DOCS / rel_path).resolve()
    if not path.exists():
        raise FileNotFoundError(f"Image not found: {path}")
    with Image.open(path) as im:
        px_w, px_h = im.size
    max_w, max_h = 15.2, 21.5
    width_cm = max_w
    height_cm = width_cm * px_h / px_w
    if height_cm > max_h:
        height_cm = max_h
        width_cm = height_cm * px_w / px_h
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.keep_with_next = True
    p.paragraph_format.line_spacing = 1.0
    run = p.add_run()
    run.add_picture(str(path), width=Cm(width_cm), height=Cm(height_cm))


def add_equation(doc: Document, line: str):
    match = re.match(r"^\*Eq\. \(([^)]+)\):\*\s*(.*)$", line.strip())
    if not match:
        return False
    number, formula = match.groups()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(8)
    p.paragraph_format.line_spacing = 1.15
    run = p.add_run(f"Eq. ({number}):  ")
    set_run_font(run, size=11, bold=True)
    run = p.add_run(html.unescape(formula))
    set_run_font(run, size=11, italic=True)
    return True


def add_bullet(doc: Document, text: str):
    p = doc.add_paragraph()
    p.paragraph_format.left_indent = Cm(0.75)
    p.paragraph_format.first_line_indent = Cm(-0.4)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.line_spacing = 1.3
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    run = p.add_run("\u2022  ")
    set_run_font(run, size=12)
    add_runs(p, text, size=12)


def add_numbered(doc: Document, number: str, text: str):
    p = doc.add_paragraph()
    p.paragraph_format.left_indent = Cm(0.9)
    p.paragraph_format.first_line_indent = Cm(-0.9)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.line_spacing = 1.3
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    run = p.add_run(f"{number}.  ")
    set_run_font(run, size=12, bold=True)
    add_runs(p, text, size=12)


def split_row(line: str) -> list[str]:
    return [cell.strip() for cell in line.strip().strip("|").split("|")]


def add_table(doc: Document, rows: list[list[str]]):
    if not rows:
        return
    header = rows[0]
    body = rows[1:]
    table = doc.add_table(rows=1 + len(body), cols=len(header))
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False

    columns = len(header)
    font_size = 8.3 if columns >= 8 else 8.8 if columns >= 6 else 9.5
    usable_width = 15.9

    # Content-aware column widths: square-root weighting keeps short columns
    # narrow without letting a single long cell dominate the table.
    lengths = []
    for col in range(columns):
        values = [header[col]] + [row[col] if col < len(row) else "" for row in body]
        lengths.append(max(6, min(90, max(len(value) for value in values))))
    weights = [length ** 0.5 for length in lengths]
    minimum = 1.3 if columns >= 8 else 1.6
    widths = [max(minimum, usable_width * weight / sum(weights)) for weight in weights]
    excess = sum(widths) - usable_width
    if excess > 0:
        adjustable = [max(0.0, width - minimum) for width in widths]
        adjustable_total = sum(adjustable) or 1.0
        widths = [width - excess * (slack / adjustable_total) for width, slack in zip(widths, adjustable)]

    tblPr = table._tbl.tblPr
    for tag in ("w:tblW", "w:tblLayout", "w:tblCellMar"):
        for element in tblPr.findall(qn(tag)):
            tblPr.remove(element)

    for index, width in enumerate(widths):
        table.columns[index].width = Cm(width)

    keep_together = len(body) <= 12

    header_row = table.rows[0]
    trPr = header_row._tr.get_or_add_trPr()
    tblHeader = OxmlElement("w:tblHeader")
    tblHeader.set(qn("w:val"), "true")
    trPr.append(tblHeader)
    trPr.append(OxmlElement("w:cantSplit"))

    for index, title in enumerate(header):
        cell = header_row.cells[index]
        cell.width = Cm(widths[index])
        cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        shade(cell._tc.get_or_add_tcPr(), "E8EEF3")
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_before = Pt(1)
        p.paragraph_format.space_after = Pt(1)
        p.paragraph_format.line_spacing = 1.0
        p.paragraph_format.keep_with_next = keep_together
        add_runs(p, title, size=font_size, bold_all=True)

    for row_index, values in enumerate(body, start=1):
        row = table.rows[row_index]
        trPr = row._tr.get_or_add_trPr()
        trPr.append(OxmlElement("w:cantSplit"))
        last_row = row_index == len(body)
        for col_index in range(columns):
            cell = row.cells[col_index]
            cell.width = Cm(widths[col_index])
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.TOP
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(1)
            p.paragraph_format.space_after = Pt(1)
            p.paragraph_format.line_spacing = 1.0
            p.paragraph_format.keep_with_next = keep_together and not last_row
            value = values[col_index] if col_index < len(values) else ""
            add_runs(p, value, size=font_size)

    # A small spacer after the table.
    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_before = Pt(0)
    spacer.paragraph_format.space_after = Pt(6)
    spacer.paragraph_format.line_spacing = 1.0


SPECIAL_START = ("#", "|", "![", "*Eq.", "*Table ", "*Figure ", "<!--", "```", "- ", "> ")


def is_special(line: str) -> bool:
    stripped = line.strip()
    if not stripped:
        return True
    if stripped.startswith(SPECIAL_START):
        return True
    if re.match(r"^\d+\.\s", stripped):
        return True
    if stripped == "---":
        return True
    return False


def build_docx(markdown: str):
    doc = Document()
    configure_document(doc)

    lines = markdown.splitlines()
    index = 0
    in_refs = False
    in_code = False

    while index < len(lines):
        raw = lines[index]
        line = raw.rstrip()
        stripped = line.strip()

        if not stripped:
            index += 1
            continue

        if stripped.startswith("<!-- TITLEPAGE:START"):
            index += 1
            title_lines = []
            while index < len(lines) and "TITLEPAGE:END" not in lines[index]:
                title_lines.append(lines[index])
                index += 1
            render_title_page(doc, title_lines)
            index += 1
            continue

        if stripped.startswith("<!-- TOC:START"):
            while index < len(lines) and "TOC:END" not in lines[index]:
                index += 1
            p = doc.add_paragraph()
            p.paragraph_format.space_after = Pt(4)
            add_field(p, r'TOC \o "1-2" \h \z \u', "Right-click and select Update Field to build the table of contents.")
            note = doc.add_paragraph()
            note.paragraph_format.space_after = Pt(10)
            add_runs(note, "If the contents are not displayed, press Ctrl+A and then F9 to update the fields.", size=9)
            index += 1
            continue

        if stripped.startswith("<!-- LOF:START"):
            while index < len(lines) and "LOF:END" not in lines[index]:
                index += 1
            p = doc.add_paragraph()
            p.paragraph_format.space_after = Pt(4)
            add_field(p, r'TOC \h \z \t "Figure Caption,1"', "Right-click and select Update Field to build the list of figures.")
            index += 1
            continue

        if stripped.startswith("<!-- LOT:START"):
            while index < len(lines) and "LOT:END" not in lines[index]:
                index += 1
            p = doc.add_paragraph()
            p.paragraph_format.space_after = Pt(4)
            add_field(p, r'TOC \h \z \t "Table Caption,1"', "Right-click and select Update Field to build the list of tables.")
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
            add_runs(p, stripped, size=11)
            index += 1
            continue

        if stripped.startswith("```"):
            in_code = not in_code
            spacer = doc.add_paragraph()
            spacer.paragraph_format.space_before = Pt(0)
            spacer.paragraph_format.space_after = Pt(4)
            spacer.paragraph_format.line_spacing = 1.0
            index += 1
            continue
        if in_code:
            p = doc.add_paragraph(style="Source Code")
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.keep_together = True
            shade(p._p.get_or_add_pPr(), "F4F6F8")
            p.add_run(raw)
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
                alt, path = match.groups()
                add_image(doc, alt, path)
            index += 1
            continue

        if stripped.startswith("# "):
            add_heading(doc, 1, stripped[2:].strip())
            index += 1
            continue
        if stripped.startswith("## "):
            add_heading(doc, 2, stripped[3:].strip())
            index += 1
            continue
        if stripped.startswith("### "):
            add_heading(doc, 3, stripped[4:].strip())
            index += 1
            continue

        if stripped.startswith("|"):
            table_lines = []
            while index < len(lines) and lines[index].strip().startswith("|"):
                table_lines.append(lines[index].strip())
                index += 1
            rows = []
            for position, table_line in enumerate(table_lines):
                cells = split_row(table_line)
                if position == 1 and all(re.fullmatch(r":?-{3,}:?", cell) for cell in cells):
                    continue
                rows.append(cells)
            add_table(doc, rows)
            continue

        if stripped.startswith("*Eq."):
            if add_equation(doc, stripped):
                index += 1
                continue

        if re.match(r"^\*Figure \d+\.", stripped):
            add_caption(doc, stripped, "Figure")
            index += 1
            continue
        if re.match(r"^\*Table \d+\.", stripped):
            add_caption(doc, stripped, "Table")
            index += 1
            continue

        if stripped.startswith("- "):
            add_bullet(doc, stripped[2:].strip())
            index += 1
            continue

        numbered = re.match(r"^(\d+)\.\s+(.*)$", stripped)
        if numbered:
            add_numbered(doc, numbered.group(1), numbered.group(2))
            index += 1
            continue

        if stripped.startswith("> "):
            p = doc.add_paragraph()
            p.paragraph_format.left_indent = Cm(1.0)
            p.paragraph_format.right_indent = Cm(1.0)
            p.paragraph_format.space_before = Pt(4)
            p.paragraph_format.space_after = Pt(8)
            p.paragraph_format.line_spacing = 1.2
            add_runs(p, stripped[2:].strip(), size=11, italic_all=True)
            index += 1
            continue

        # Paragraph: collect until a blank line or a new block.
        paragraph_lines = [stripped]
        index += 1
        while index < len(lines):
            candidate = lines[index].strip()
            if not candidate or is_special(candidate):
                break
            paragraph_lines.append(candidate)
            index += 1
        text = " ".join(paragraph_lines)
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        p.paragraph_format.line_spacing = 1.5
        p.paragraph_format.space_after = Pt(6)
        add_runs(p, text, size=12)

    core = doc.core_properties
    core.title = "CardioCare: Design and Implementation of a Machine Learning-Based Heart Disease Prediction System"
    core.subject = "Academic project report"
    core.author = "[STUDENT FULL NAME]"
    core.keywords = "heart disease; machine learning; model evaluation; CardioCare"
    core.comments = "Generated from docs/CardioCare_Academic_Project_Report.md"

    doc.save(OUT_DOCX)


def main():
    markdown, order = assemble()
    build_docx(markdown)
    print(f"Markdown: {OUT_MD} ({len(markdown.splitlines())} lines)")
    print(f"Word:     {OUT_DOCX} ({OUT_DOCX.stat().st_size / 1024:.1f} KB)")
    print(f"Citations: {len(order)} references")


if __name__ == "__main__":
    main()
