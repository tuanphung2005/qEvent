#!/usr/bin/env python3
"""Polish Pandoc-generated DOCX reports for qEvent deliverables."""
import sys
from docx import Document
from docx.shared import Cm, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

FONT = 'Liberation Sans'
MONO = 'Liberation Mono'
TEXT = RGBColor(0x0F, 0x17, 0x2A)
MUTED = RGBColor(0x47, 0x55, 0x69)
BLUE = RGBColor(0x1D, 0x4E, 0xD8)
DARK_BLUE = RGBColor(0x25, 0x63, 0xEB)


def set_font(style, name=FONT, size=None, bold=None, color=None):
    f = style.font
    f.name = name
    rpr = style.element.get_or_add_rPr()
    rfonts = rpr.find(qn('w:rFonts'))
    if rfonts is None:
        rfonts = OxmlElement('w:rFonts')
        rpr.append(rfonts)
    for attr in ('w:ascii', 'w:hAnsi', 'w:cs', 'w:eastAsia'):
        rfonts.set(qn(attr), name)
    for attr in ('w:asciiTheme', 'w:hAnsiTheme', 'w:csTheme', 'w:eastAsiaTheme', 'w:cstheme'):
        if rfonts.get(qn(attr)) is not None:
            del rfonts.attrib[qn(attr)]
    if size is not None:
        f.size = Pt(size)
    if bold is not None:
        f.bold = bold
    if color is not None:
        f.color.rgb = color


def set_cell_shading(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = tcPr.find(qn('w:shd'))
    if shd is None:
        shd = OxmlElement('w:shd')
        tcPr.append(shd)
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'), fill)


def set_table_borders(table, color='CBD5E1'):
    tblPr = table._tbl.tblPr
    borders = tblPr.find(qn('w:tblBorders'))
    if borders is None:
        borders = OxmlElement('w:tblBorders')
        tblPr.append(borders)
    for edge in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
        el = borders.find(qn('w:' + edge))
        if el is None:
            el = OxmlElement('w:' + edge)
            borders.append(el)
        el.set(qn('w:val'), 'single')
        el.set(qn('w:sz'), '4')
        el.set(qn('w:space'), '0')
        el.set(qn('w:color'), color)


def set_repeat_header(row):
    trPr = row._tr.get_or_add_trPr()
    el = OxmlElement('w:tblHeader')
    el.set(qn('w:val'), 'true')
    trPr.append(el)


def set_cell_margins(table, top=55, bottom=55, left=90, right=90):
    tblPr = table._tbl.tblPr
    mar = tblPr.find(qn('w:tblCellMar'))
    if mar is None:
        mar = OxmlElement('w:tblCellMar')
        tblPr.append(mar)
    for edge, val in (('top', top), ('left', left), ('bottom', bottom), ('right', right)):
        el = mar.find(qn('w:' + edge))
        if el is None:
            el = OxmlElement('w:' + edge)
            mar.append(el)
        el.set(qn('w:w'), str(val))
        el.set(qn('w:type'), 'dxa')


def add_field(paragraph, instr):
    run = paragraph.add_run()
    fld_begin = OxmlElement('w:fldChar')
    fld_begin.set(qn('w:fldCharType'), 'begin')
    run._r.append(fld_begin)
    run2 = paragraph.add_run()
    instr_el = OxmlElement('w:instrText')
    instr_el.set(qn('xml:space'), 'preserve')
    instr_el.text = f' {instr} '
    run2._r.append(instr_el)
    run3 = paragraph.add_run()
    fld_end = OxmlElement('w:fldChar')
    fld_end.set(qn('w:fldCharType'), 'end')
    run3._r.append(fld_end)
    for r in (run, run2, run3):
        r.font.name = FONT
        r.font.size = Pt(8.5)
        r.font.color.rgb = MUTED


def style_docx(path, footer_label='qEvent Mobile'):
    doc = Document(path)

    sec = doc.sections[0]
    sec.page_width = Cm(21.0)
    sec.page_height = Cm(29.7)
    sec.top_margin = Cm(2.0)
    sec.bottom_margin = Cm(1.9)
    sec.left_margin = Cm(2.1)
    sec.right_margin = Cm(2.1)
    sec.header_distance = Cm(1.0)
    sec.footer_distance = Cm(0.9)

    styles = doc.styles
    if 'Normal' in styles:
        s = styles['Normal']
        set_font(s, size=10.5, color=TEXT)
        s.paragraph_format.line_spacing = 1.25
        s.paragraph_format.space_after = Pt(5)

    for name in ('Body Text', 'First Paragraph', 'Compact'):
        if name in styles:
            s = styles[name]
            set_font(s, size=10.5, color=TEXT)
            s.paragraph_format.line_spacing = 1.25
            s.paragraph_format.space_after = Pt(5)
            if name != 'Compact':
                s.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY

    if 'Title' in styles:
        s = styles['Title']
        set_font(s, size=23, bold=True, color=TEXT)
        s.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
        s.paragraph_format.space_after = Pt(8)
    if 'Subtitle' in styles:
        s = styles['Subtitle']
        set_font(s, size=12, bold=False, color=MUTED)
        s.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
        s.paragraph_format.space_after = Pt(14)
    for name in ('Author', 'Date'):
        if name in styles:
            s = styles[name]
            set_font(s, size=10, bold=False, color=MUTED)
            s.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
            s.paragraph_format.space_after = Pt(4)

    if 'Heading 1' in styles:
        s = styles['Heading 1']
        set_font(s, size=17, bold=True, color=BLUE)
        s.paragraph_format.space_before = Pt(16)
        s.paragraph_format.space_after = Pt(8)
        s.paragraph_format.keep_with_next = True
    if 'Heading 2' in styles:
        s = styles['Heading 2']
        set_font(s, size=13, bold=True, color=TEXT)
        s.paragraph_format.space_before = Pt(12)
        s.paragraph_format.space_after = Pt(4)
        s.paragraph_format.keep_with_next = True
    if 'Heading 3' in styles:
        s = styles['Heading 3']
        set_font(s, size=11.5, bold=True, color=DARK_BLUE)
        s.paragraph_format.space_before = Pt(9)
        s.paragraph_format.space_after = Pt(3)
        s.paragraph_format.keep_with_next = True
    if 'Image Caption' in styles:
        s = styles['Image Caption']
        set_font(s, size=9, bold=False, color=MUTED)
        s.font.italic = True
        s.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
        s.paragraph_format.space_before = Pt(2)
        s.paragraph_format.space_after = Pt(8)
    if 'Source Code' in styles:
        s = styles['Source Code']
        set_font(s, name=MONO, size=8, color=TEXT)
        s.paragraph_format.line_spacing = 1.05
        s.paragraph_format.space_after = Pt(5)
    if 'Verbatim Char' in styles:
        set_font(styles['Verbatim Char'], name=MONO, size=9, color=RGBColor(0x1E, 0x3A, 0x8A))

    first_h1 = None
    for p in doc.paragraphs:
        if p.style.name == 'Heading 1' and first_h1 is None:
            first_h1 = p
        if p.text.strip() == '' and p._p.findall('.//' + qn('w:drawing')):
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    if first_h1 is not None:
        first_h1.paragraph_format.page_break_before = True

    for table in doc.tables:
        table.alignment = WD_TABLE_ALIGNMENT.CENTER
        table.autofit = True
        set_table_borders(table)
        set_cell_margins(table)
        ncols = len(table.columns)
        fs = Pt(8.3 if ncols >= 5 else 8.8)
        for r_idx, row in enumerate(table.rows):
            if r_idx == 0:
                set_repeat_header(row)
            for cell in row.cells:
                if r_idx == 0:
                    set_cell_shading(cell, 'E9F0FD')
                cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
                for p in cell.paragraphs:
                    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
                    p.paragraph_format.space_after = Pt(1)
                    p.paragraph_format.space_before = Pt(1)
                    p.paragraph_format.line_spacing = 1.1
                    for run in p.runs:
                        run.font.name = FONT
                        run.font.size = fs
                        run.font.color.rgb = TEXT
                        if r_idx == 0:
                            run.font.bold = True

    footer = sec.footer
    fp = footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    fp.paragraph_format.space_before = Pt(0)
    fp.paragraph_format.space_after = Pt(0)
    run = fp.add_run(f'{footer_label}  ·  Trang ')
    run.font.name = FONT
    run.font.size = Pt(8.5)
    run.font.color.rgb = MUTED
    add_field(fp, 'PAGE')
    run = fp.add_run(' / ')
    run.font.name = FONT
    run.font.size = Pt(8.5)
    run.font.color.rgb = MUTED
    add_field(fp, 'NUMPAGES')

    doc.save(path)
    print(f'styled {path}')


if __name__ == '__main__':
    path = sys.argv[1]
    label = sys.argv[2] if len(sys.argv) > 2 else 'qEvent Mobile'
    style_docx(path, label)
