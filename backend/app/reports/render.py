"""Render a Report as an Excel workbook (openpyxl) or an A4 PDF (reportlab)."""

from __future__ import annotations

from datetime import datetime
from io import BytesIO
from typing import Any
from xml.sax.saxutils import escape

from openpyxl import Workbook
from openpyxl.cell import WriteOnlyCell
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from reportlab.graphics.charts.barcharts import VerticalBarChart
from reportlab.graphics.shapes import Drawing, String
from reportlab.lib import colors
from reportlab.lib.enums import TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas as pdf_canvas
from reportlab.platypus import (
    HRFlowable,
    KeepTogether,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
)
from reportlab.platypus import Table as PdfTable
from reportlab.platypus import TableStyle

from app.reports.builders import Chart, ColKind, Report, Table, fmt

APP_NAME = "Hotel Booking Cancellation Analyzer"
SOURCE_TEXT = "Hotel Booking Demand Dataset (Antonio, de Almeida & Nunes, 2019, Data in Brief 22)"
NUMERIC_KINDS = {"int", "pct", "dec1", "dec2", "dec3", "dec4"}


def generated_label(iso_ts: str) -> str:
    """'2026-12-06T07:15:00+00:00' -> '06-12-2026 07:15 UTC'."""
    try:
        return datetime.fromisoformat(iso_ts).strftime("%d-%m-%Y %H:%M UTC")
    except ValueError:
        return iso_ts


def file_name(report: Report, extension: str) -> str:
    stamp = datetime.fromisoformat(report.generated_at).strftime("%Y%m%d-%H%M")
    return f"laporan-{report.slug}-{stamp}.{extension}"


# ---------------------------------------------------------------------------
# Excel
# ---------------------------------------------------------------------------

EXCEL_FORMATS: dict[str, str] = {
    "int": "#,##0",
    "pct": "0.0%",
    "dec1": "#,##0.0",
    "dec2": "#,##0.00",
    "dec3": "0.000",
    "dec4": "0.0000",
}
BOLD = Font(bold=True)
TITLE_FONT = Font(bold=True, size=14)
MUTED_FONT = Font(color="595959", italic=True)
HEADER_FILL = PatternFill("solid", fgColor="E7E6E6")
HEADER_BORDER = Border(bottom=Side(style="thin", color="7F7F7F"))
WRAP = Alignment(wrap_text=True, vertical="top")


def _cell(ws: Any, value: Any, *, font: Font | None = None, number_format: str | None = None,
          fill: PatternFill | None = None, border: Border | None = None,
          alignment: Alignment | None = None) -> WriteOnlyCell:
    cell = WriteOnlyCell(ws, value=value)
    if font:
        cell.font = font
    if number_format:
        cell.number_format = number_format
    if fill:
        cell.fill = fill
    if border:
        cell.border = border
    if alignment:
        cell.alignment = alignment
    return cell


def _excel_value(value: Any, kind: ColKind) -> Any:
    if value is None or (isinstance(value, float) and value != value):
        return None
    return value if kind in NUMERIC_KINDS else str(value)


def _column_width(header: str, values: list[Any], kind: ColKind) -> float:
    longest = max([len(header)] + [len(fmt(v, kind)) for v in values[:500]])
    return min(max(longest + 2, 10), 60)


def _write_summary_sheet(wb: Workbook, report: Report, sheet_names: dict[int, str]) -> None:
    ws = wb.create_sheet("Ringkasan")
    ws.column_dimensions["A"].width = 36
    ws.column_dimensions["B"].width = 100

    def line(label: Any = None, value: Any = None, *, font: Font | None = None) -> None:
        ws.append([_cell(ws, label, font=font, alignment=WRAP), _cell(ws, value, alignment=WRAP)])

    line(report.title, font=TITLE_FONT)
    line(report.purpose)
    line()
    line("Aplikasi", APP_NAME)
    line("Dibuat", generated_label(report.generated_at))
    line("Ukuran sampel (n)", report.sample_size)
    line("Filter", report.filters_text)
    line("Sumber data", SOURCE_TEXT)
    line()
    line("Temuan utama", font=BOLD)
    for i, finding in enumerate(report.key_findings, start=1):
        line(f"{i}.", finding)
    for s_idx, section in enumerate(report.sections, start=1):
        line()
        line(f"{s_idx}. {section.heading}", font=BOLD)
        for paragraph in section.paragraphs:
            line(None, paragraph)
        for label, value in section.facts:
            line(label, value)
        for table in section.tables:
            if table.in_excel:
                line("Tabel", f"{table.title} (lihat sheet \"{sheet_names[id(table)]}\")")
    line()
    line("Catatan metodologi", font=BOLD)
    for note in report.notes:
        line(None, note)
    ws.freeze_panes = "A2"


def _unique_sheet_name(name: str, used: set[str]) -> str:
    base = "".join(ch for ch in name if ch not in '[]:*?/\\')[:31] or "Tabel"
    candidate, i = base, 2
    while candidate.lower() in used:
        suffix = f" ({i})"
        candidate = base[: 31 - len(suffix)] + suffix
        i += 1
    used.add(candidate.lower())
    return candidate


def _write_table_sheet(wb: Workbook, table: Table, name: str) -> None:
    ws = wb.create_sheet(name)
    for idx, (header, kind) in enumerate(table.columns, start=1):
        values = [row[idx - 1] for row in table.rows]
        ws.column_dimensions[get_column_letter(idx)].width = _column_width(header, values, kind)

    ws.append([_cell(ws, table.title, font=BOLD)])
    if table.note:
        ws.append([_cell(ws, table.note, font=MUTED_FONT)])
    ws.append([])
    header_row = 4 if table.note else 3
    ws.append([
        _cell(ws, header, font=BOLD, fill=HEADER_FILL, border=HEADER_BORDER, alignment=WRAP)
        for header, _ in table.columns
    ])
    for row in table.rows:
        ws.append([
            _cell(ws, _excel_value(value, kind), number_format=EXCEL_FORMATS.get(kind))
            for value, (_, kind) in zip(row, table.columns)
        ])
    ws.freeze_panes = f"A{header_row + 1}"
    last_col = get_column_letter(len(table.columns))
    ws.auto_filter.ref = f"A{header_row}:{last_col}{header_row + max(len(table.rows), 1)}"


def _write_data_sheet(wb: Workbook, df: Any) -> None:
    ws = wb.create_sheet("Data")
    for idx, col in enumerate(df.columns, start=1):
        ws.column_dimensions[get_column_letter(idx)].width = min(max(len(str(col)) + 2, 10), 30)
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = f"A1:{get_column_letter(len(df.columns))}{len(df) + 1}"
    ws.append([_cell(ws, str(c), font=BOLD, fill=HEADER_FILL, border=HEADER_BORDER) for c in df.columns])
    clean = df.astype(object).where(df.notna(), None)
    for row in clean.itertuples(index=False, name=None):
        ws.append(row)


def render_xlsx(report: Report) -> bytes:
    wb = Workbook(write_only=True)
    used: set[str] = {"ringkasan", "data"}
    excel_tables = [t for s in report.sections for t in s.tables if t.in_excel]
    sheet_names = {id(t): _unique_sheet_name(t.sheet, used) for t in excel_tables}

    _write_summary_sheet(wb, report, sheet_names)
    for table in excel_tables:
        _write_table_sheet(wb, table, sheet_names[id(table)])
    if report.data_frame is not None:
        _write_data_sheet(wb, report.data_frame)

    wb.properties.title = report.title
    wb.properties.creator = APP_NAME
    buffer = BytesIO()
    wb.save(buffer)
    return buffer.getvalue()


# ---------------------------------------------------------------------------
# PDF
# ---------------------------------------------------------------------------

INK = colors.HexColor("#1F2328")
MUTED = colors.HexColor("#5B6168")
RULE = colors.HexColor("#B8BCC2")
HEADER_BG = colors.HexColor("#EEF0F2")
BAR = colors.HexColor("#3A5A78")

PAGE_W, PAGE_H = A4
MARGIN = 18 * mm
CONTENT_W = PAGE_W - 2 * MARGIN

# Built-in PDF fonts only cover Windows-1252; map the few symbols the app uses.
_SYMBOLS = {"α": "alpha", "χ²": "chi-square", "χ": "chi", "≈": "~", "≤": "<=", "≥": ">=", "→": "->"}


def _plain_text(value: Any) -> str:
    text = str(value)
    for symbol, plain in _SYMBOLS.items():
        text = text.replace(symbol, plain)
    return text.encode("cp1252", "replace").decode("cp1252")


def _pdf_text(value: Any) -> str:
    """Sanitized and XML-escaped, for reportlab Paragraph markup."""
    return escape(_plain_text(value))


STYLES = {
    "brand": ParagraphStyle("brand", fontName="Helvetica", fontSize=8, leading=10, textColor=MUTED),
    "title": ParagraphStyle("title", fontName="Helvetica-Bold", fontSize=17, leading=21, textColor=INK, spaceBefore=2, spaceAfter=4),
    "lead": ParagraphStyle("lead", fontName="Helvetica", fontSize=10, leading=14, textColor=MUTED, spaceAfter=8),
    "h2": ParagraphStyle("h2", fontName="Helvetica-Bold", fontSize=12, leading=15, textColor=INK, spaceBefore=12, spaceAfter=5),
    "h3": ParagraphStyle("h3", fontName="Helvetica-Bold", fontSize=9.5, leading=12, textColor=INK, spaceBefore=6, spaceAfter=3),
    "body": ParagraphStyle("body", fontName="Helvetica", fontSize=9.5, leading=13.5, textColor=INK, spaceAfter=5),
    "item": ParagraphStyle("item", fontName="Helvetica", fontSize=9.5, leading=13.5, textColor=INK, leftIndent=14, firstLineIndent=-14, spaceAfter=3),
    "label": ParagraphStyle("label", fontName="Helvetica", fontSize=9, leading=12, textColor=MUTED),
    "value": ParagraphStyle("value", fontName="Helvetica", fontSize=9, leading=12, textColor=INK),
    "cell": ParagraphStyle("cell", fontName="Helvetica", fontSize=8, leading=10, textColor=INK),
    "cell_r": ParagraphStyle("cell_r", fontName="Helvetica", fontSize=8, leading=10, textColor=INK, alignment=TA_RIGHT),
    "head": ParagraphStyle("head", fontName="Helvetica-Bold", fontSize=8, leading=10, textColor=INK),
    "head_r": ParagraphStyle("head_r", fontName="Helvetica-Bold", fontSize=8, leading=10, textColor=INK, alignment=TA_RIGHT),
    "note": ParagraphStyle("note", fontName="Helvetica-Oblique", fontSize=7.5, leading=10, textColor=MUTED, spaceBefore=2, spaceAfter=6),
}


def _p(text: Any, style: str) -> Paragraph:
    return Paragraph(_pdf_text(text), STYLES[style])


def _facts_table(rows: list[tuple[str, str]], label_width: float = 55 * mm) -> PdfTable:
    table = PdfTable(
        [[_p(label, "label"), _p(value, "value")] for label, value in rows],
        colWidths=[label_width, CONTENT_W - label_width],
        hAlign="LEFT",
    )
    table.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 1.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 1.5),
    ]))
    return table


def _column_widths(table: Table) -> list[float]:
    weights = []
    for idx, (header, kind) in enumerate(table.columns):
        cells = [fmt(row[idx], kind) for row in table.rows[:200]]
        longest = max([len(header)] + [len(c) for c in cells])
        weights.append(min(max(longest, 5), 60 if kind == "text" else 14))
    total = sum(weights)
    return [CONTENT_W * w / total for w in weights]


def _data_table(table: Table) -> list[Any]:
    numeric = [kind in NUMERIC_KINDS for _, kind in table.columns]
    header = [_p(h, "head_r" if num else "head") for (h, _), num in zip(table.columns, numeric)]
    body = [
        [_p(fmt(v, kind), "cell_r" if num else "cell") for v, (_, kind), num in zip(row, table.columns, numeric)]
        for row in table.rows
    ]
    pdf_table = PdfTable([header, *body], colWidths=_column_widths(table), repeatRows=1, hAlign="LEFT")
    pdf_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), HEADER_BG),
        ("LINEABOVE", (0, 0), (-1, 0), 0.8, INK),
        ("LINEBELOW", (0, 0), (-1, 0), 0.5, INK),
        ("LINEBELOW", (0, 1), (-1, -2), 0.25, RULE),
        ("LINEBELOW", (0, -1), (-1, -1), 0.8, INK),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
    ]))
    flow: list[Any] = [_p(table.title, "h3"), pdf_table]
    if table.note:
        flow.append(_p(table.note, "note"))
    else:
        flow.append(Spacer(1, 6))
    return flow


def _bar_chart(chart: Chart) -> list[Any]:
    if not chart.values:
        return []
    height = 62 * mm
    drawing = Drawing(CONTENT_W, height)
    bars = VerticalBarChart()
    bars.x, bars.y = 16 * mm, 16 * mm
    bars.width, bars.height = CONTENT_W - 20 * mm, height - 22 * mm
    is_pct = chart.kind == "pct"
    bars.data = [[v * 100 if is_pct else v for v in chart.values]]
    bars.bars[0].fillColor = BAR
    bars.bars[0].strokeColor = None
    bars.valueAxis.valueMin = 0
    if is_pct:
        bars.valueAxis.valueMax = 100
        bars.valueAxis.valueStep = 20
    bars.valueAxis.labels.fontName = "Helvetica"
    bars.valueAxis.labels.fontSize = 7
    bars.valueAxis.labelTextFormat = lambda v: fmt(v, "int")
    bars.valueAxis.strokeColor = RULE
    bars.valueAxis.visibleGrid = True
    bars.valueAxis.gridStrokeColor = colors.HexColor("#E3E5E8")
    bars.categoryAxis.strokeColor = RULE
    many = len(chart.labels) > 6
    bars.categoryAxis.categoryNames = [_plain_text(label)[:16] for label in chart.labels]
    bars.categoryAxis.labels.fontName = "Helvetica"
    bars.categoryAxis.labels.fontSize = 6.5 if many else 7.5
    bars.categoryAxis.labels.angle = 35 if many else 0
    bars.categoryAxis.labels.boxAnchor = "ne" if many else "n"
    bars.barLabelFormat = (lambda v: fmt(v / 100, "pct")) if is_pct else (lambda v: fmt(v, "int"))
    bars.barLabels.fontName = "Helvetica"
    bars.barLabels.fontSize = 6.5
    bars.barLabels.nudge = 6
    drawing.add(bars)
    drawing.add(String(0, height - 4 * mm, _plain_text(chart.y_label), fontName="Helvetica", fontSize=7, fillColor=MUTED))
    drawing.add(String(CONTENT_W / 2, 0, _plain_text(chart.x_label), fontName="Helvetica", fontSize=7,
                       fillColor=MUTED, textAnchor="middle"))
    return [KeepTogether([_p(chart.title, "h3"), drawing, Spacer(1, 6)])]


class _NumberedCanvas(pdf_canvas.Canvas):
    """Two-pass canvas so the footer can say 'Halaman x dari y'."""

    report_title = ""

    def __init__(self, *args: Any, **kwargs: Any) -> None:
        super().__init__(*args, **kwargs)
        self._pages: list[dict[str, Any]] = []

    def showPage(self) -> None:  # noqa: N802 (reportlab API)
        self._pages.append(dict(self.__dict__))
        self._startPage()

    def save(self) -> None:
        total = len(self._pages)
        for state in self._pages:
            self.__dict__.update(state)
            self.setStrokeColor(RULE)
            self.setLineWidth(0.4)
            self.line(MARGIN, 13 * mm, PAGE_W - MARGIN, 13 * mm)
            self.setFont("Helvetica", 7.5)
            self.setFillColor(MUTED)
            self.drawString(MARGIN, 9 * mm, f"{APP_NAME}  |  {self.report_title}")
            self.drawRightString(PAGE_W - MARGIN, 9 * mm, f"Halaman {self._pageNumber} dari {total}")
            super().showPage()
        super().save()


def render_pdf(report: Report) -> bytes:
    story: list[Any] = [
        _p(f"{APP_NAME.upper()}  |  LAPORAN ANALISIS", "brand"),
        _p(report.title, "title"),
        _p(report.purpose, "lead"),
        _facts_table([
            ("Dibuat", generated_label(report.generated_at)),
            ("Ukuran sampel (n)", fmt(report.sample_size, "int")),
            ("Filter", report.filters_text),
            ("Sumber data", SOURCE_TEXT),
        ], label_width=38 * mm),
        Spacer(1, 6),
        HRFlowable(width="100%", thickness=0.8, color=INK, spaceBefore=2, spaceAfter=4),
        _p("Temuan utama", "h2"),
    ]
    story += [_p(f"{i}.  {finding}", "item") for i, finding in enumerate(report.key_findings, start=1)]

    for s_idx, section in enumerate(report.sections, start=1):
        story.append(_p(f"{s_idx}. {section.heading}", "h2"))
        story += [_p(paragraph, "body") for paragraph in section.paragraphs]
        if section.facts:
            story += [_facts_table(section.facts), Spacer(1, 6)]
        for chart in section.charts:
            story += _bar_chart(chart)
        for table in section.tables:
            story += _data_table(table)

    story.append(_p("Catatan metodologi", "h2"))
    story += [_p(f"-  {note}", "item") for note in report.notes]

    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=MARGIN,
        rightMargin=MARGIN,
        topMargin=16 * mm,
        bottomMargin=20 * mm,
        title=report.title,
        author=APP_NAME,
    )
    canvas_cls = type("ReportCanvas", (_NumberedCanvas,), {"report_title": _plain_text(report.title)})
    doc.build(story, canvasmaker=canvas_cls)
    return buffer.getvalue()
