from io import BytesIO
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, Border, Side, PatternFill, numbers
from services.calculation import calc_line_item


def export_project_excel(project, titles_with_items):
    """Generate Excel file for a project."""
    wb = Workbook()
    ws = wb.active
    ws.title = project['name'][:31]

    # Styles
    header_font = Font(bold=True, size=12)
    title_font = Font(bold=True, size=11)
    title_fill = PatternFill(start_color="D9E1F2", end_color="D9E1F2", fill_type="solid")
    currency_fmt = '#,##0.00 €'
    thin_border = Border(
        left=Side(style='thin'), right=Side(style='thin'),
        top=Side(style='thin'), bottom=Side(style='thin')
    )

    # Project header
    ws.append([project['name']])
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=10)
    ws['A1'].font = Font(bold=True, size=14)
    if project.get('customer'):
        ws.append([f"Kunde: {project['customer']}"])
    ws.append([])

    # Column headers
    col_headers = [
        'Pos', 'Artikel-Nr.', 'Beschreibung', 'Anzahl', 'EK',
        'Aufschlag', 'VK', 'AZ (Min)', 'Stundenlohn', 'Lohnanteil',
        'GP/Stk.', 'VK Gesamt', 'AZ Gesamt'
    ]
    ws.append(col_headers)
    header_row = ws.max_row
    for col_idx in range(1, len(col_headers) + 1):
        cell = ws.cell(row=header_row, column=col_idx)
        cell.font = header_font
        cell.border = thin_border
        cell.alignment = Alignment(horizontal='center', wrap_text=True)

    # Column widths
    widths = [6, 15, 35, 8, 12, 10, 12, 10, 12, 12, 12, 14, 10]
    for i, w in enumerate(widths, 1):
        ws.column_dimensions[ws.cell(row=1, column=i).column_letter].width = w

    project_total_vk = 0
    project_total_minutes = 0

    for title_data in titles_with_items:
        title = title_data['title']
        items = title_data['items']

        # Title row
        ws.append([])
        ws.append([title['name']])
        title_row = ws.max_row
        ws.merge_cells(start_row=title_row, start_column=1, end_row=title_row, end_column=13)
        cell = ws.cell(row=title_row, column=1)
        cell.font = title_font
        cell.fill = title_fill

        title_total_vk = 0
        title_total_minutes = 0

        for pos, item in enumerate(items, 1):
            computed = calc_line_item(
                item['ek'], item['surcharge'],
                item['time_minutes'], item['hourly_rate'],
                item['quantity']
            )
            row_data = [
                pos,
                item['article_number'],
                item['description'],
                item['quantity'],
                item['ek'],
                f"{item['surcharge'] * 100:.0f}%",
                computed['vk'],
                item['time_minutes'],
                item['hourly_rate'],
                computed['labor'],
                computed['gp_unit'],
                computed['vk_total'],
                computed['time_total'],
            ]
            ws.append(row_data)
            row_num = ws.max_row
            for col_idx in range(1, 14):
                cell = ws.cell(row=row_num, column=col_idx)
                cell.border = thin_border
            # Currency formatting
            for col_idx in [5, 7, 9, 10, 11, 12]:
                ws.cell(row=row_num, column=col_idx).number_format = currency_fmt

            title_total_vk += computed['vk_total']
            title_total_minutes += computed['time_total']

        # Title subtotals
        ws.append([
            '', '', 'Zwischensumme', '', '', '', '', '', '', '',
            '', round(title_total_vk, 2), round(title_total_minutes, 2)
        ])
        sub_row = ws.max_row
        for col_idx in [3, 12, 13]:
            cell = ws.cell(row=sub_row, column=col_idx)
            cell.font = Font(bold=True)
            cell.border = thin_border
        ws.cell(row=sub_row, column=12).number_format = currency_fmt

        project_total_vk += title_total_vk
        project_total_minutes += title_total_minutes

    # Project totals
    ws.append([])
    ws.append([
        '', '', 'GESAMTSUMME', '', '', '', '', '', '', '',
        '', round(project_total_vk, 2), round(project_total_minutes, 2)
    ])
    total_row = ws.max_row
    for col_idx in [3, 12, 13]:
        cell = ws.cell(row=total_row, column=col_idx)
        cell.font = Font(bold=True, size=12)
        cell.border = thin_border
    ws.cell(row=total_row, column=12).number_format = currency_fmt

    hours = project_total_minutes / 60
    days = hours / 8
    weeks = hours / 40
    ws.append(['', '', f'Stunden: {hours:.1f} | Tage: {days:.1f} | Wochen: {weeks:.1f}'])

    output = BytesIO()
    wb.save(output)
    output.seek(0)
    return output
