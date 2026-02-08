import os
from openpyxl import load_workbook
from config import UPLOAD_FOLDER


def save_upload(file):
    """Save uploaded file and return its path."""
    os.makedirs(UPLOAD_FOLDER, exist_ok=True)
    filepath = os.path.join(UPLOAD_FOLDER, file.filename)
    file.save(filepath)
    return filepath


def preview_excel(filepath, max_rows=5):
    """Read first rows from Excel file for preview."""
    wb = load_workbook(filepath, read_only=True, data_only=True)
    ws = wb.active
    rows = []
    columns = []
    for i, row in enumerate(ws.iter_rows(values_only=False)):
        if i == 0:
            columns = [cell.value or f"Column {j+1}" for j, cell in enumerate(row)]
            continue
        if i > max_rows:
            break
        rows.append([cell.value for cell in row])
    wb.close()
    return {'columns': columns, 'rows': rows, 'filepath': filepath}


def import_excel(filepath, col_article, col_description, col_price,
                 discount_percent, additional_discount_percent=0):
    """Import all rows from Excel using column mapping."""
    wb = load_workbook(filepath, read_only=True, data_only=True)
    ws = wb.active
    items = []
    for i, row in enumerate(ws.iter_rows(values_only=True)):
        if i == 0:
            continue  # skip header
        values = list(row)
        try:
            article = str(values[col_article] or '').strip()
            description = str(values[col_description] or '').strip()
            price_raw = values[col_price]
            if price_raw is None:
                continue
            list_price = float(price_raw)
        except (IndexError, ValueError, TypeError):
            continue
        if not article:
            continue
        intermediate = list_price * (1 - discount_percent / 100)
        if additional_discount_percent:
            ek = intermediate * (1 - additional_discount_percent / 100)
        else:
            ek = intermediate
        items.append({
            'article_number': article,
            'description': description,
            'list_price': round(list_price, 2),
            'ek': round(ek, 2),
        })
    wb.close()
    return items


def cleanup_upload(filepath):
    """Remove temporary upload file."""
    try:
        os.remove(filepath)
    except OSError:
        pass
