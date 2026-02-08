from io import BytesIO
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from services.calculation import calc_line_item


def export_project_pdf(project, titles_with_items):
    """Generate PDF quote for a project."""
    buf = BytesIO()
    doc = SimpleDocTemplate(
        buf, pagesize=A4,
        leftMargin=15 * mm, rightMargin=15 * mm,
        topMargin=20 * mm, bottomMargin=20 * mm,
    )
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'TitleStyle', parent=styles['Heading1'], fontSize=16, spaceAfter=6
    )
    subtitle_style = ParagraphStyle(
        'SubtitleStyle', parent=styles['Heading2'], fontSize=12, spaceAfter=4
    )
    normal = styles['Normal']

    elements = []

    # Header
    elements.append(Paragraph(project['name'], title_style))
    if project.get('customer'):
        elements.append(Paragraph(f"Kunde: {project['customer']}", normal))
    elements.append(Spacer(1, 10 * mm))

    project_total_vk = 0

    for title_data in titles_with_items:
        title = title_data['title']
        items = title_data['items']

        elements.append(Paragraph(title['name'], subtitle_style))

        # Table
        table_data = [['Pos', 'Beschreibung', 'Anzahl', 'Einzelpreis', 'Gesamtpreis']]
        title_total = 0

        for pos, item in enumerate(items, 1):
            computed = calc_line_item(
                item['ek'], item['surcharge'],
                item['time_minutes'], item['hourly_rate'],
                item['quantity']
            )
            table_data.append([
                str(pos),
                item['description'] or item['article_number'],
                f"{item['quantity']:.0f}" if item['quantity'] == int(item['quantity']) else f"{item['quantity']:.2f}",
                f"{computed['gp_unit']:,.2f} €",
                f"{computed['vk_total']:,.2f} €",
            ])
            title_total += computed['vk_total']

        table_data.append(['', '', '', 'Zwischensumme:', f"{title_total:,.2f} €"])
        project_total_vk += title_total

        col_widths = [25 * mm, 75 * mm, 20 * mm, 30 * mm, 30 * mm]
        t = Table(table_data, colWidths=col_widths)
        t.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#D9E1F2')),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 8),
            ('ALIGN', (2, 0), (-1, -1), 'RIGHT'),
            ('GRID', (0, 0), (-1, -2), 0.5, colors.grey),
            ('LINEABOVE', (0, -1), (-1, -1), 1, colors.black),
            ('FONTNAME', (0, -1), (-1, -1), 'Helvetica-Bold'),
            ('TOPPADDING', (0, 0), (-1, -1), 3),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
        ]))
        elements.append(t)
        elements.append(Spacer(1, 6 * mm))

    # Grand total
    elements.append(Spacer(1, 4 * mm))
    total_table = Table(
        [['Gesamtsumme (netto):', f"{project_total_vk:,.2f} €"]],
        colWidths=[150 * mm, 30 * mm]
    )
    total_table.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (-1, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 11),
        ('ALIGN', (-1, 0), (-1, -1), 'RIGHT'),
        ('LINEABOVE', (0, 0), (-1, 0), 2, colors.black),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
    ]))
    elements.append(total_table)

    doc.build(elements)
    buf.seek(0)
    return buf
