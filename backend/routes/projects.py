from flask import Blueprint, request, jsonify
from database.db import get_db
from services.calculation import calc_line_item

bp = Blueprint('projects', __name__, url_prefix='/api/projects')


@bp.route('', methods=['GET'])
def list_projects():
    db = get_db()
    rows = db.execute(
        'SELECT * FROM projects ORDER BY updated_at DESC'
    ).fetchall()
    result = []
    for r in rows:
        title_count = db.execute(
            'SELECT COUNT(*) as cnt FROM titles WHERE project_id = ?', (r['id'],)
        ).fetchone()['cnt']
        # Calculate total VK
        items = db.execute('''
            SELECT li.* FROM line_items li
            JOIN titles t ON li.title_id = t.id
            WHERE t.project_id = ?
        ''', (r['id'],)).fetchall()
        total_vk = 0
        for item in items:
            computed = calc_line_item(
                item['ek'], item['surcharge'],
                item['time_minutes'], item['hourly_rate'],
                item['quantity']
            )
            total_vk += computed['vk_total']
        result.append({**dict(r), 'title_count': title_count, 'total_vk': round(total_vk, 2)})
    db.close()
    return jsonify(result)


@bp.route('', methods=['POST'])
def create_project():
    data = request.get_json()
    db = get_db()
    cursor = db.execute(
        'INSERT INTO projects (name, customer, default_hourly_rate, default_surcharge) VALUES (?, ?, ?, ?)',
        (data['name'], data.get('customer', ''), data.get('default_hourly_rate', 120.0), data.get('default_surcharge', 1.0))
    )
    db.commit()
    project_id = cursor.lastrowid
    db.close()
    return jsonify({'id': project_id}), 201


@bp.route('/<int:id>', methods=['GET'])
def get_project(id):
    db = get_db()
    row = db.execute('SELECT * FROM projects WHERE id = ?', (id,)).fetchone()
    if not row:
        db.close()
        return jsonify({'error': 'Not found'}), 404
    db.close()
    return jsonify(dict(row))


@bp.route('/<int:id>', methods=['PUT'])
def update_project(id):
    data = request.get_json()
    db = get_db()
    db.execute(
        'UPDATE projects SET name = ?, customer = ?, default_hourly_rate = ?, default_surcharge = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        (data['name'], data.get('customer', ''), data.get('default_hourly_rate', 120.0), data.get('default_surcharge', 1.0), id)
    )
    db.commit()
    db.close()
    return jsonify({'ok': True})


@bp.route('/<int:id>', methods=['DELETE'])
def delete_project(id):
    db = get_db()
    db.execute('DELETE FROM projects WHERE id = ?', (id,))
    db.commit()
    db.close()
    return jsonify({'ok': True})


@bp.route('/<int:id>/duplicate', methods=['POST'])
def duplicate_project(id):
    db = get_db()
    proj = db.execute('SELECT * FROM projects WHERE id = ?', (id,)).fetchone()
    if not proj:
        db.close()
        return jsonify({'error': 'Not found'}), 404

    cursor = db.execute(
        'INSERT INTO projects (name, customer, default_hourly_rate, default_surcharge) VALUES (?, ?, ?, ?)',
        (f"{proj['name']} (Kopie)", proj['customer'], proj['default_hourly_rate'], proj['default_surcharge'])
    )
    new_project_id = cursor.lastrowid

    titles = db.execute(
        'SELECT * FROM titles WHERE project_id = ? ORDER BY position', (id,)
    ).fetchall()
    for t in titles:
        tc = db.execute(
            'INSERT INTO titles (project_id, name, position) VALUES (?, ?, ?)',
            (new_project_id, t['name'], t['position'])
        )
        new_title_id = tc.lastrowid
        items = db.execute(
            'SELECT * FROM line_items WHERE title_id = ? ORDER BY position', (t['id'],)
        ).fetchall()
        for item in items:
            db.execute(
                'INSERT INTO line_items (title_id, article_number, description, quantity, ek, surcharge, time_minutes, hourly_rate, position) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
                (new_title_id, item['article_number'], item['description'], item['quantity'],
                 item['ek'], item['surcharge'], item['time_minutes'], item['hourly_rate'], item['position'])
            )

    db.commit()
    db.close()
    return jsonify({'id': new_project_id}), 201


@bp.route('/<int:id>/summary', methods=['GET'])
def project_summary(id):
    from services.calculation import calc_title_summary as _calc_title_summary
    db = get_db()
    proj = db.execute('SELECT * FROM projects WHERE id = ?', (id,)).fetchone()
    if not proj:
        db.close()
        return jsonify({'error': 'Not found'}), 404

    # Read internal hourly rate from settings
    rate_row = db.execute(
        "SELECT value FROM app_settings WHERE key = 'internal_hourly_rate'"
    ).fetchone()
    internal_hourly_rate = float(rate_row['value']) if rate_row else 80.0

    titles = db.execute(
        'SELECT * FROM titles WHERE project_id = ? ORDER BY position', (id,)
    ).fetchall()

    total_ek = 0
    total_vk = 0
    total_minutes = 0
    total_labor = 0
    total_material_margin = 0
    title_summaries = []

    for t in titles:
        items = db.execute(
            'SELECT * FROM line_items WHERE title_id = ? ORDER BY position', (t['id'],)
        ).fetchall()
        ts = _calc_title_summary([dict(i) for i in items], internal_hourly_rate)
        title_summaries.append({
            'title_id': t['id'],
            'title_name': t['name'],
            'total_ek': ts['total_ek'],
            'total_vk': ts['total_vk'],
            'total_minutes': ts['total_minutes'],
            'material_margin': ts['material_margin'],
            'deckungsbeitrag': ts.get('deckungsbeitrag', 0),
            'deckungsbeitrag_percent': ts.get('deckungsbeitrag_percent', 0),
        })
        total_ek += ts['total_ek']
        total_vk += ts['total_vk']
        total_minutes += ts['total_minutes']
        total_labor += ts['total_labor']
        total_material_margin += ts['material_margin']

    internal_labor_cost = (total_minutes / 60) * internal_hourly_rate
    deckungsbeitrag = total_vk - total_ek - internal_labor_cost
    deckungsbeitrag_percent = (deckungsbeitrag / total_vk * 100) if total_vk else 0

    db.close()
    return jsonify({
        'project': dict(proj),
        'titles': title_summaries,
        'total_ek': round(total_ek, 2),
        'total_vk': round(total_vk, 2),
        'total_minutes': round(total_minutes, 2),
        'total_hours': round(total_minutes / 60, 2),
        'total_days': round(total_minutes / 60 / 8, 2),
        'total_weeks': round(total_minutes / 60 / 40, 2),
        'total_labor': round(total_labor, 2),
        'material_margin': round(total_material_margin, 2),
        'internal_labor_cost': round(internal_labor_cost, 2),
        'deckungsbeitrag': round(deckungsbeitrag, 2),
        'deckungsbeitrag_percent': round(deckungsbeitrag_percent, 2),
        'internal_hourly_rate': internal_hourly_rate,
    })
