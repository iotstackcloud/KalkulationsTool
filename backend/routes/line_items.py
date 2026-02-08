from flask import Blueprint, request, jsonify
from database.db import get_db
from services.calculation import calc_line_item

bp = Blueprint('line_items', __name__, url_prefix='/api/line-items')


def serialize_item(row):
    item = dict(row)
    computed = calc_line_item(
        item['ek'], item['surcharge'],
        item['time_minutes'], item['hourly_rate'],
        item['quantity']
    )
    item.update(computed)
    return item


@bp.route('', methods=['GET'])
def list_line_items():
    title_id = request.args.get('title_id')
    if not title_id:
        return jsonify({'error': 'title_id required'}), 400
    db = get_db()
    rows = db.execute(
        'SELECT * FROM line_items WHERE title_id = ? ORDER BY position', (title_id,)
    ).fetchall()
    db.close()
    return jsonify([serialize_item(r) for r in rows])


@bp.route('', methods=['POST'])
def create_line_item():
    data = request.get_json()
    db = get_db()
    max_pos = db.execute(
        'SELECT COALESCE(MAX(position), -1) as mp FROM line_items WHERE title_id = ?',
        (data['title_id'],)
    ).fetchone()['mp']
    cursor = db.execute(
        'INSERT INTO line_items (title_id, article_number, description, quantity, ek, surcharge, time_minutes, hourly_rate, position) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        (data['title_id'], data.get('article_number', ''), data.get('description', ''),
         data.get('quantity', 1), data.get('ek', 0), data.get('surcharge', 1.0),
         data.get('time_minutes', 0), data.get('hourly_rate', 120.0), max_pos + 1)
    )
    db.commit()
    item_id = cursor.lastrowid
    row = db.execute('SELECT * FROM line_items WHERE id = ?', (item_id,)).fetchone()
    db.close()
    return jsonify(serialize_item(row)), 201


@bp.route('/batch', methods=['POST'])
def batch_create():
    data = request.get_json()
    title_id = data['title_id']
    items = data['items']
    db = get_db()
    max_pos = db.execute(
        'SELECT COALESCE(MAX(position), -1) as mp FROM line_items WHERE title_id = ?',
        (title_id,)
    ).fetchone()['mp']
    created = []
    for i, item in enumerate(items):
        cursor = db.execute(
            'INSERT INTO line_items (title_id, article_number, description, quantity, ek, surcharge, time_minutes, hourly_rate, position) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            (title_id, item.get('article_number', ''), item.get('description', ''),
             item.get('quantity', 1), item.get('ek', 0), item.get('surcharge', 1.0),
             item.get('time_minutes', 0), item.get('hourly_rate', 120.0), max_pos + 1 + i)
        )
        row = db.execute('SELECT * FROM line_items WHERE id = ?', (cursor.lastrowid,)).fetchone()
        created.append(serialize_item(row))
    db.commit()
    db.close()
    return jsonify(created), 201


@bp.route('/<int:id>', methods=['PUT'])
def update_line_item(id):
    data = request.get_json()
    db = get_db()
    db.execute(
        'UPDATE line_items SET article_number = ?, description = ?, quantity = ?, ek = ?, surcharge = ?, time_minutes = ?, hourly_rate = ? WHERE id = ?',
        (data.get('article_number', ''), data.get('description', ''),
         data.get('quantity', 1), data.get('ek', 0), data.get('surcharge', 1.0),
         data.get('time_minutes', 0), data.get('hourly_rate', 120.0), id)
    )
    db.commit()
    row = db.execute('SELECT * FROM line_items WHERE id = ?', (id,)).fetchone()
    db.close()
    if not row:
        return jsonify({'error': 'Not found'}), 404
    return jsonify(serialize_item(row))


@bp.route('/<int:id>', methods=['DELETE'])
def delete_line_item(id):
    db = get_db()
    db.execute('DELETE FROM line_items WHERE id = ?', (id,))
    db.commit()
    db.close()
    return jsonify({'ok': True})


@bp.route('/reorder', methods=['PUT'])
def reorder_items():
    data = request.get_json()
    db = get_db()
    for i, item_id in enumerate(data['order']):
        db.execute('UPDATE line_items SET position = ? WHERE id = ?', (i, item_id))
    db.commit()
    db.close()
    return jsonify({'ok': True})
