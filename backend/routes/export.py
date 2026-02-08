from flask import Blueprint, jsonify, send_file
from database.db import get_db
from services.excel_export import export_project_excel
from services.pdf_export import export_project_pdf

bp = Blueprint('export', __name__, url_prefix='/api/export')


def get_project_data(project_id):
    db = get_db()
    project = db.execute('SELECT * FROM projects WHERE id = ?', (project_id,)).fetchone()
    if not project:
        db.close()
        return None, None
    project = dict(project)

    titles = db.execute(
        'SELECT * FROM titles WHERE project_id = ? ORDER BY position', (project_id,)
    ).fetchall()

    titles_with_items = []
    for t in titles:
        items = db.execute(
            'SELECT * FROM line_items WHERE title_id = ? ORDER BY position', (t['id'],)
        ).fetchall()
        titles_with_items.append({
            'title': dict(t),
            'items': [dict(i) for i in items],
        })

    db.close()
    return project, titles_with_items


@bp.route('/excel/<int:project_id>', methods=['GET'])
def export_excel(project_id):
    project, titles_with_items = get_project_data(project_id)
    if not project:
        return jsonify({'error': 'Project not found'}), 404
    output = export_project_excel(project, titles_with_items)
    filename = f"{project['name']}.xlsx"
    return send_file(output, mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                     as_attachment=True, download_name=filename)


@bp.route('/pdf/<int:project_id>', methods=['GET'])
def export_pdf(project_id):
    project, titles_with_items = get_project_data(project_id)
    if not project:
        return jsonify({'error': 'Project not found'}), 404
    output = export_project_pdf(project, titles_with_items)
    filename = f"{project['name']}.pdf"
    return send_file(output, mimetype='application/pdf',
                     as_attachment=True, download_name=filename)
