"""Build the editable academic manuscript from the audited Markdown source."""

from __future__ import annotations

import re
from pathlib import Path

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE as RT
from docx.shared import Cm, Pt, RGBColor


ROOT = Path(__file__).parent
SOURCE = ROOT / "AI赋能初高中物理实验教学的证据驱动范式_研究稿.md"
OUTPUT = ROOT / "AI赋能初高中物理实验教学的证据驱动范式_研究稿.docx"
INK = RGBColor(26, 39, 47)
MUTED = RGBColor(80, 94, 103)
BLUE = "DCE9EE"
GRID = "D5DEE1"


def set_font(style, latin="Times New Roman", east="宋体", size=10.5, bold=False):
    style.font.name = latin
    style.font.size = Pt(size)
    style.font.bold = bold
    style.font.color.rgb = INK
    rpr = style.element.get_or_add_rPr()
    fonts = rpr.rFonts
    if fonts is None:
        fonts = OxmlElement("w:rFonts")
        rpr.insert(0, fonts)
    fonts.set(qn("w:eastAsia"), east)


def set_run_font(run, east="宋体", latin="Times New Roman"):
    run.font.name = latin
    rpr = run._element.get_or_add_rPr()
    fonts = rpr.rFonts
    if fonts is None:
        fonts = OxmlElement("w:rFonts")
        rpr.insert(0, fonts)
    fonts.set(qn("w:eastAsia"), east)


def set_cell_border(cell, color=GRID):
    tcpr = cell._tc.get_or_add_tcPr()
    borders = tcpr.first_child_found_in("w:tcBorders")
    if borders is None:
        borders = OxmlElement("w:tcBorders")
        tcpr.append(borders)
    for side in ("top", "left", "bottom", "right"):
        el = borders.find(qn("w:" + side))
        if el is None:
            el = OxmlElement("w:" + side)
            borders.append(el)
        el.set(qn("w:val"), "single")
        el.set(qn("w:sz"), "4")
        el.set(qn("w:color"), color)


def shade(cell, fill):
    tcpr = cell._tc.get_or_add_tcPr()
    el = OxmlElement("w:shd")
    el.set(qn("w:fill"), fill)
    tcpr.append(el)


def cell_margins(cell, top=85, start=95, bottom=85, end=95):
    tcpr = cell._tc.get_or_add_tcPr()
    mar = tcpr.first_child_found_in("w:tcMar")
    if mar is None:
        mar = OxmlElement("w:tcMar")
        tcpr.append(mar)
    for side, value in (("top", top), ("start", start), ("bottom", bottom), ("end", end)):
        e = mar.find(qn("w:" + side))
        if e is None:
            e = OxmlElement("w:" + side)
            mar.append(e)
        e.set(qn("w:w"), str(value))
        e.set(qn("w:type"), "dxa")


def add_inline(p, string):
    # Keep scholarly citations and scientific notation as editable text.
    string = re.sub(r"\\\((.*?)\\\)", lambda m: math_text(m.group(1)), string)
    chunks = re.split(r"(\*\*[^*]+\*\*|`[^`]+`)", string)
    for chunk in chunks:
        if not chunk:
            continue
        is_bold = chunk.startswith("**") and chunk.endswith("**")
        is_code = chunk.startswith("`") and chunk.endswith("`")
        content = chunk[2:-2] if is_bold else chunk[1:-1] if is_code else chunk
        content = re.sub(r"\[([^\]]+)\]\((https?://[^)]+)\)", r"\1（\2）", content)
        for piece in re.split(r"(https?://[^\s，。；）]+)", content):
            if not piece:
                continue
            if piece.startswith(("http://", "https://")):
                add_hyperlink(p, piece, "原文")
            else:
                run = p.add_run(piece)
                run.bold = is_bold
                set_run_font(run)
                if is_code:
                    run.font.size = Pt(9)


def add_hyperlink(paragraph, url, label):
    rid = paragraph.part.relate_to(url, RT.HYPERLINK, is_external=True)
    h = OxmlElement("w:hyperlink")
    h.set(qn("r:id"), rid)
    run = OxmlElement("w:r")
    props = OxmlElement("w:rPr")
    color = OxmlElement("w:color")
    color.set(qn("w:val"), "385A7B")
    props.append(color)
    underline = OxmlElement("w:u")
    underline.set(qn("w:val"), "single")
    props.append(underline)
    run.append(props)
    t = OxmlElement("w:t")
    t.text = label
    run.append(t)
    h.append(run)
    paragraph._p.append(h)


def math_text(raw):
    """Linearize the manuscript's simple inline math to editable Unicode."""
    s = raw.replace(r"\pi", "π").replace(r"\approx", "≈")
    s = s.replace(r"\theta_0", "θ₀")
    s = s.replace(r"\bar v", "v̄").replace(r"\mathrm m", "m")
    s = s.replace(r"\,", " ")
    s = re.sub(r"\\sqrt\{([^{}]+)\}", r"√(\1)", s)
    s = s.replace("^2", "²")
    return s


def setup_styles(doc):
    sec = doc.sections[0]
    sec.page_width, sec.page_height = Cm(21), Cm(29.7)
    sec.top_margin, sec.bottom_margin = Cm(2.25), Cm(2.2)
    sec.left_margin, sec.right_margin = Cm(2.35), Cm(2.35)
    sec.header_distance, sec.footer_distance = Cm(1), Cm(1)

    styles = doc.styles
    normal = styles["Normal"]
    set_font(normal)
    normal.paragraph_format.line_spacing = 1.3
    normal.paragraph_format.space_after = Pt(5)
    normal.paragraph_format.first_line_indent = Pt(21)
    normal.paragraph_format.widow_control = True

    for name, size, before, after in (("Title", 17, 0, 10), ("Heading 1", 13.5, 15, 7), ("Heading 2", 11.5, 10, 5), ("Heading 3", 10.5, 8, 3)):
        s = styles[name]
        set_font(s, east="黑体", size=size, bold=True)
        s.paragraph_format.first_line_indent = Pt(0)
        s.paragraph_format.space_before = Pt(before)
        s.paragraph_format.space_after = Pt(after)
        s.paragraph_format.keep_with_next = True
        s.paragraph_format.line_spacing = 1.15
    title_ppr = styles["Title"].element.get_or_add_pPr()
    title_border = title_ppr.find(qn("w:pBdr"))
    if title_border is not None:
        title_ppr.remove(title_border)

    if "Caption" in styles:
        s = styles["Caption"]
        set_font(s, east="宋体", size=9.2)
        s.font.color.rgb = MUTED
        s.paragraph_format.first_line_indent = Pt(0)
        s.paragraph_format.space_before = Pt(3)
        s.paragraph_format.space_after = Pt(10)
        s.paragraph_format.line_spacing = 1.1

    header = sec.header.paragraphs[0]
    header.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    run = header.add_run("AI赋能物理实验教学的证据驱动范式  ·  研究参考稿")
    set_run_font(run, east="宋体")
    run.font.size, run.font.color.rgb = Pt(8), MUTED
    footer = sec.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = footer.add_run("—  ")
    set_run_font(run)
    fld = OxmlElement("w:fldSimple")
    fld.set(qn("w:instr"), "PAGE")
    footer._p.append(fld)
    run = footer.add_run("  —")
    set_run_font(run)


def make_table(doc, rows):
    if not rows:
        return
    cols = len(rows[0])
    if cols == 0:
        return
    tbl = doc.add_table(rows=len(rows), cols=cols)
    tbl.autofit = False
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    available = 16.3
    if cols == 4:
        widths = [2.35, 4.45, 4.75, 4.75]
    elif cols == 3:
        widths = [3.05, 6.55, 6.7]
    elif cols == 2:
        widths = [4.1, 12.2]
    else:
        widths = [available / cols] * cols
    for i, row in enumerate(rows):
        for j, value in enumerate(row):
            cell = tbl.cell(i, j)
            cell.width = Cm(widths[j])
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            cell_margins(cell)
            set_cell_border(cell)
            if i == 0:
                shade(cell, BLUE)
            elif i % 2 == 0:
                shade(cell, "F7F9FA")
            p = cell.paragraphs[0]
            p.style = doc.styles["Normal"]
            p.paragraph_format.first_line_indent = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.15
            if j == 0 and len(value) < 11:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            add_inline(p, value.strip())
            for run in p.runs:
                run.font.size = Pt(8.8 if cols >= 4 else 9)
                run.bold = i == 0
        trpr = tbl.rows[i]._tr.get_or_add_trPr()
        no_split = OxmlElement("w:cantSplit")
        trpr.append(no_split)
    trpr = tbl.rows[0]._tr.get_or_add_trPr()
    repeat = OxmlElement("w:tblHeader")
    repeat.set(qn("w:val"), "true")
    trpr.append(repeat)
    doc.add_paragraph().paragraph_format.space_after = Pt(1)


def table_row(line):
    return [re.sub(r"\\\|", "|", x).strip() for x in line.strip().strip("|").split("|")]


def build():
    lines = SOURCE.read_text(encoding="utf-8").splitlines()
    doc = Document()
    setup_styles(doc)
    i = 0
    first_heading = True
    ref_mode = False
    while i < len(lines):
        line = lines[i].strip()
        if not line:
            i += 1
            continue
        image_match = re.match(r"!\[(.*?)\]\((.*?)\)$", line)
        if image_match:
            alt, rel = image_match.groups()
            p = doc.add_paragraph()
            p.paragraph_format.first_line_indent = Pt(0)
            p.paragraph_format.space_before = Pt(5)
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.keep_with_next = True
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.add_run().add_picture(str(ROOT / rel), width=Cm(16.2))
            cap_text = alt
            if i + 2 < len(lines) and re.match(r"^图\s*\d+", lines[i + 2].strip()):
                cap_text = lines[i + 2].strip()
                i += 2
            cap = doc.add_paragraph(style="Caption")
            cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
            add_inline(cap, cap_text)
            i += 1
            continue
        if line.startswith("|") and i + 1 < len(lines) and re.match(r"^\|?\s*:?-{3,}", lines[i+1].strip()):
            rows = [table_row(line)]
            i += 2
            while i < len(lines) and lines[i].lstrip().startswith("|"):
                rows.append(table_row(lines[i]))
                i += 1
            make_table(doc, rows)
            continue
        if line.startswith("#"):
            level = len(line) - len(line.lstrip("#"))
            label = line[level:].strip()
            if first_heading:
                p = doc.add_paragraph(style="Title")
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                add_inline(p, label)
                first_heading = False
            else:
                p = doc.add_paragraph(style=f"Heading {min(level, 3)}")
                add_inline(p, label)
                if "参考文献" in label:
                    ref_mode = True
            i += 1
            continue
        if re.match(r"^\*\*表\s*\d+", line):
            p = doc.add_paragraph(style="Caption")
            p.paragraph_format.keep_with_next = True
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            add_inline(p, line)
            i += 1
            continue
        if line.startswith("---"):
            i += 1
            continue
        if line.startswith("——以") or line.startswith("作者："):
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p.paragraph_format.first_line_indent = Pt(0)
            p.paragraph_format.space_after = Pt(8 if line.startswith("——以") else 14)
            add_inline(p, line)
            for run in p.runs:
                run.font.size = Pt(10 if line.startswith("——以") else 9)
            i += 1
            continue
        if line.startswith("- ") or re.match(r"^\d+\. ", line):
            p = doc.add_paragraph(style="List Bullet" if line.startswith("- ") else "List Number")
            p.paragraph_format.first_line_indent = Pt(0)
            add_inline(p, re.sub(r"^(?:- |\d+\. )", "", line))
            i += 1
            continue
        paragraph_lines = [line]
        i += 1
        while i < len(lines):
            next_line = lines[i].strip()
            if not next_line or next_line.startswith(("#", "!", "|", "---")) or re.match(r"^\*\*表\s*\d+", next_line):
                break
            paragraph_lines.append(next_line)
            i += 1
        p = doc.add_paragraph()
        if ref_mode or re.match(r"^\[\d+\]", line):
            p.paragraph_format.first_line_indent = Cm(-0.55)
            p.paragraph_format.left_indent = Cm(0.55)
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_after = Pt(4)
            for run in p.runs:
                run.font.size = Pt(9)
        else:
            p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        add_inline(p, " ".join(paragraph_lines))
        if ref_mode:
            for run in p.runs:
                run.font.size = Pt(9)
    doc.core_properties.title = "AI赋能初高中物理实验教学的证据驱动范式与平台设计"
    doc.core_properties.subject = "格物实验室平台的设计框架研究稿"
    doc.save(OUTPUT)
    print(OUTPUT)


if __name__ == "__main__":
    build()
