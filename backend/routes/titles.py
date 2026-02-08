from flask import Blueprint, request, jsonify
from database.db import get_db

bp = Blueprint('titles', __name__, url_prefix='/api/titles')


@bp.route('', methods=['GET'])
def list_titles():
    project_id = request.args.get('project_id')
    if not project_id:
        return jsonify({'error': 'project_id required'}), 400
    db = get_db()
    rows = db.execute(
        'SELECT * FROM titles WHERE project_id = ? ORDER BY position', (project_id,)
    ).fetchall()
    db.close()
    return jsonify([dict(r) for r in rows])


@bp.route('', methods=['POST'])
def create_title():
    data = request.get_json()
    db = get_db()
    # Get next position
    max_pos = db.execute(
        'SELECT COALESCE(MAX(position), -1) as mp FROM titles WHERE project_id = ?',
        (data['project_id'],)
    ).fetchone()['mp']
    cursor = db.execute(
        'INSERT INTO titles (project_id, name, position) VALUES (?, ?, ?)',
        (data['project_id'], data['name'], max_pos + 1)
    )
    db.commit()
    title_id = cursor.lastrowid
    row = db.execute('SELECT * FROM titles WHERE id = ?', (title_id,)).fetchone()
    db.close()
    return jsonify(dict(row)), 201


@bp.route('/<int:id>', methods=['PUT'])
def update_title(id):
    data = request.get_json()
    db = get_db()
    db.execute(
        'UPDATE titles SET name = ? WHERE id = ?',
        (data['name'], id)
    )
    db.commit()
    db.close()
    return jsonify({'ok': True})


@bp.route('/<int:id>', methods=['DELETE'])
def delete_title(id):
    db = get_db()
    db.execute('DELETE FROM titles WHERE id = ?', (id,))
    db.commit()
    db.close()
    return jsonify({'ok': True})


@bp.route('/reorder', methods=['PUT'])
def reorder_titles():
    data = request.get_json()
    db = get_db()
    for i, title_id in enumerate(data['order']):
        db.execute('UPDATE titles SET position = ? WHERE id = ?', (i, title_id))
    db.commit()
    db.close()
    return jsonify({'ok': True})


@bp.route('/<int:id>/copy', methods=['POST'])
def copy_title(id):
    """Copy a title (with all its line items) to another project."""
    data = request.get_json()
    target_project_id = data.get('target_project_id')
    if not target_project_id:
        return jsonify({'error': 'target_project_id required'}), 400

    db = get_db()
    title = db.execute('SELECT * FROM titles WHERE id = ?', (id,)).fetchone()
    if not title:
        db.close()
        return jsonify({'error': 'Not found'}), 404

    max_pos = db.execute(
        'SELECT COALESCE(MAX(position), -1) as mp FROM titles WHERE project_id = ?',
        (target_project_id,)
    ).fetchone()['mp']

    cursor = db.execute(
        'INSERT INTO titles (project_id, name, position) VALUES (?, ?, ?)',
        (target_project_id, title['name'], max_pos + 1)
    )
    new_title_id = cursor.lastrowid

    items = db.execute(
        'SELECT * FROM line_items WHERE title_id = ? ORDER BY position', (id,)
    ).fetchall()
    for item in items:
        db.execute(
            'INSERT INTO line_items (title_id, article_number, description, quantity, ek, surcharge, time_minutes, hourly_rate, position) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            (new_title_id, item['article_number'], item['description'], item['quantity'],
             item['ek'], item['surcharge'], item['time_minutes'], item['hourly_rate'], item['position'])
        )

    db.commit()
    db.close()
    return jsonify({'id': new_title_id}), 201
