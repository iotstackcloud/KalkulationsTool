import os
import sys

# Add backend directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from flask import Flask
from flask_cors import CORS
from config import UPLOAD_FOLDER, MAX_CONTENT_LENGTH
from database.db import init_db
from routes import price_lists, articles, projects, titles, line_items, export, settings

app = Flask(__name__)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = MAX_CONTENT_LENGTH
CORS(app)

# Register blueprints
app.register_blueprint(price_lists.bp)
app.register_blueprint(articles.bp)
app.register_blueprint(projects.bp)
app.register_blueprint(titles.bp)
app.register_blueprint(line_items.bp)
app.register_blueprint(export.bp)
app.register_blueprint(settings.bp)


@app.route('/api/health')
def health():
    return {'status': 'ok'}


if __name__ == '__main__':
    init_db()
    os.makedirs(UPLOAD_FOLDER, exist_ok=True)
    app.run(debug=True, port=5000)
