from flask import Blueprint, request, jsonify
from database.db import get_db
from services.excel_import import save_upload, preview_excel, import_excel, cleanup_upload

bp = Blueprint('price_lists', __name__, url_prefix='/api/price-lists')


@bp.route('', methods=['GET'])
def list_price_lists():
    db = get_db()
    rows = db.execute(
        'SELECT id, name, filename, discount_percent, additional_discount_percent, created_at FROM price_lists ORDER BY created_at DESC'
    ).fetchall()
    result = []
    for r in rows:
        count = db.execute(
            'SELECT COUNT(*) as cnt FROM price_list_items WHERE price_list_id = ?', (r['id'],)
        ).fetchone()['cnt']
        result.append({**dict(r), 'item_count': count})
    db.close()
    return jsonify(result)


@bp.route('/<int:id>', methods=['GET'])
def get_price_list(id):
    db = get_db()
    row = db.execute('SELECT * FROM price_lists WHERE id = ?', (id,)).fetchone()
    if not row:
        db.close()
        return jsonify({'error': 'Not found'}), 404
    result = dict(row)
    db.close()
    return jsonify(result)


@bp.route('/<int:id>', methods=['DELETE'])
def delete_price_list(id):
    db = get_db()
    db.execute('DELETE FROM price_lists WHERE id = ?', (id,))
    db.commit()
    db.close()
    return jsonify({'ok': True})


@bp.route('/<int:id>/items', methods=['GET'])
def list_items(id):
    db = get_db()
    search = request.args.get('search', '')
    if search:
        rows = db.execute(
            'SELECT * FROM price_list_items WHERE price_list_id = ? AND (article_number LIKE ? OR description LIKE ?) ORDER BY article_number',
            (id, f'%{search}%', f'%{search}%')
        ).fetchall()
    else:
        rows = db.execute(
            'SELECT * FROM price_list_items WHERE price_list_id = ? ORDER BY article_number',
            (id,)
        ).fetchall()
    db.close()
    return jsonify([dict(r) for r in rows])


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
def import_price_list():
    data = request.get_json()
    filepath = data.get('filepath')
    name = data.get('name', 'Unnamed')
    col_article = data.get('col_article', 0)
    col_description = data.get('col_description', 1)
    col_price = data.get('col_price', 2)
    discount_percent = float(data.get('discount_percent', 0))
    additional_discount_percent = float(data.get('additional_discount_percent', 0))

    try:
        items = import_excel(
            filepath, col_article, col_description, col_price,
            discount_percent, additional_discount_percent
        )
    except Exception as e:
        return jsonify({'error': str(e)}), 400
    finally:
        cleanup_upload(filepath)

    db = get_db()
    cursor = db.execute(
        'INSERT INTO price_lists (name, filename, discount_percent, additional_discount_percent) VALUES (?, ?, ?, ?)',
        (name, data.get('filename', ''), discount_percent, additional_discount_percent)
    )
    price_list_id = cursor.lastrowid

    for item in items:
        db.execute(
            'INSERT INTO price_list_items (price_list_id, article_number, description, list_price, ek) VALUES (?, ?, ?, ?, ?)',
            (price_list_id, item['article_number'], item['description'], item['list_price'], item['ek'])
        )
        # Also add/update article master
        existing = db.execute(
            'SELECT id FROM articles WHERE article_number = ?', (item['article_number'],)
        ).fetchone()
        if existing:
            db.execute(
                'UPDATE articles SET description = ?, list_price = ?, ek = ?, price_list_id = ? WHERE id = ?',
                (item['description'], item['list_price'], item['ek'], price_list_id, existing['id'])
            )
        else:
            db.execute(
                'INSERT INTO articles (article_number, description, list_price, ek, price_list_id) VALUES (?, ?, ?, ?, ?)',
                (item['article_number'], item['description'], item['list_price'], item['ek'], price_list_id)
            )

    db.commit()
    db.close()
    return jsonify({'id': price_list_id, 'imported_count': len(items)})
