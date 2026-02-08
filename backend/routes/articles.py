from flask import Blueprint, request, jsonify
from database.db import get_db
from services.excel_import import save_upload, preview_excel, cleanup_upload

bp = Blueprint('articles', __name__, url_prefix='/api/articles')


@bp.route('', methods=['GET'])
def list_articles():
    db = get_db()
    search = request.args.get('search', '')
    price_list_id = request.args.get('price_list_id')
    limit = request.args.get('limit', 100, type=int)

    query = 'SELECT a.*, pl.name as price_list_name FROM articles a LEFT JOIN price_lists pl ON a.price_list_id = pl.id WHERE 1=1'
    params = []

    if search:
        query += ' AND (a.article_number LIKE ? OR a.description LIKE ?)'
        params.extend([f'%{search}%', f'%{search}%'])
    if price_list_id:
        query += ' AND a.price_list_id = ?'
        params.append(price_list_id)

    query += ' ORDER BY a.article_number LIMIT ?'
    params.append(limit)

    rows = db.execute(query, params).fetchall()
    db.close()
    return jsonify([dict(r) for r in rows])


@bp.route('/<int:id>', methods=['GET'])
def get_article(id):
    db = get_db()
    row = db.execute(
        'SELECT a.*, pl.name as price_list_name FROM articles a LEFT JOIN price_lists pl ON a.price_list_id = pl.id WHERE a.id = ?',
        (id,)
    ).fetchone()
    db.close()
    if not row:
        return jsonify({'error': 'Not found'}), 404
    return jsonify(dict(row))


@bp.route('', methods=['POST'])
def create_article():
    data = request.get_json()
    db = get_db()
    cursor = db.execute(
        'INSERT INTO articles (article_number, description, list_price, ek) VALUES (?, ?, ?, ?)',
        (data['article_number'], data.get('description', ''), data.get('list_price', 0), data.get('ek', 0))
    )
    db.commit()
    article_id = cursor.lastrowid
    db.close()
    return jsonify({'id': article_id}), 201


@bp.route('/<int:id>', methods=['PUT'])
def update_article(id):
    data = request.get_json()
    db = get_db()
    db.execute(
        'UPDATE articles SET article_number = ?, description = ?, list_price = ?, ek = ? WHERE id = ?',
        (data['article_number'], data.get('description', ''), data.get('list_price', 0), data.get('ek', 0), id)
    )
    db.commit()
    db.close()
    return jsonify({'ok': True})


@bp.route('/<int:id>', methods=['DELETE'])
def delete_article(id):
    db = get_db()
    db.execute('DELETE FROM articles WHERE id = ?', (id,))
    db.commit()
    db.close()
    return jsonify({'ok': True})


@bp.route('/upload', methods=['POST'])
def upload_preview():
    if 'file' not in request.files:
        return jsonify({'error': 'No file uploaded'}), 400
    file = request.files['file']
    if not file.filename:
        return jsonify({'error': 'No file selected'}), 400
    filepath = save_upload(file)
    try:
        preview = preview_excel(filepath)
        return jsonify({
            'filename': file.filename,
            'filepath': filepath,
            'columns': preview['columns'],
            'rows': preview['rows'],
        })
    except Exception as e:
        cleanup_upload(filepath)
        return jsonify({'error': str(e)}), 400


@bp.route('/import', methods=['POST'])
def import_articles():
    data = request.get_json()
    filepath = data.get('filepath')
    col_article = data.get('col_article', 0)
    col_description = data.get('col_description', 1)
    col_price = data.get('col_price', 2)
    discount_percent = float(data.get('discount_percent', 0))
    additional_discount_percent = float(data.get('additional_discount_percent', 0))

    from openpyxl import load_workbook
    from services.calculation import calc_ek
    try:
        wb = load_workbook(filepath, read_only=True, data_only=True)
        ws = wb.active
        items = []
        for i, row in enumerate(ws.iter_rows(values_only=True)):
            if i == 0:
                continue
            values = list(row)
            try:
                article_number = str(values[col_article] or '').strip()
                description = str(values[col_description] or '').strip()
                price_raw = values[col_price]
                if price_raw is None:
                    continue
                list_price = float(price_raw)
            except (IndexError, ValueError, TypeError):
                continue
            if not article_number:
                continue
            ek = calc_ek(list_price, discount_percent, additional_discount_percent)
            items.append({
                'article_number': article_number,
                'description': description,
                'list_price': round(list_price, 2),
                'ek': round(ek, 2),
            })
        wb.close()
    except Exception as e:
        return jsonify({'error': str(e)}), 400
    finally:
        cleanup_upload(filepath)

    db = get_db()
    imported = 0
    updated = 0
    for item in items:
        existing = db.execute(
            'SELECT id FROM articles WHERE article_number = ?', (item['article_number'],)
        ).fetchone()
        if existing:
            db.execute(
                'UPDATE articles SET description = ?, list_price = ?, ek = ? WHERE id = ?',
                (item['description'], item['list_price'], item['ek'], existing['id'])
            )
            updated += 1
        else:
            db.execute(
                'INSERT INTO articles (article_number, description, list_price, ek) VALUES (?, ?, ?, ?)',
                (item['article_number'], item['description'], item['list_price'], item['ek'])
            )
            imported += 1
    db.commit()
    db.close()
    return jsonify({'imported': imported, 'updated': updated})
