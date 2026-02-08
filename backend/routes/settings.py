from flask import Blueprint, request, jsonify
from database.db import get_db

bp = Blueprint('settings', __name__, url_prefix='/api/settings')


@bp.route('', methods=['GET'])
def get_settings():
    db = get_db()
    rows = db.execute('SELECT key, value FROM app_settings').fetchall()
    db.close()
    return jsonify({row['key']: row['value'] for row in rows})


@bp.route('/<key>', methods=['PUT'])
def update_setting(key):
    data = request.get_json()
    value = data.get('value')
    if value is None:
        return jsonify({'error': 'value is required'}), 400
    db = get_db()
    db.execute(
        'INSERT OR REPLACE INTO app_settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)',
        (key, str(value))
    )
    db.commit()
    db.close()
    return jsonify({'ok': True})
