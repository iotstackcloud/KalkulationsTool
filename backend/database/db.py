import sqlite3
import os
from config import DATABASE_PATH, BASE_DIR


def get_db():
    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db():
    schema_path = os.path.join(BASE_DIR, 'database', 'schema.sql')
    with open(schema_path, 'r', encoding='utf-8') as f:
        schema = f.read()
    conn = get_db()
    conn.executescript(schema)
    conn.commit()
    # Migrations for existing databases
    _migrate(conn)
    conn.close()


def _migrate(conn):
    """Add columns that may be missing in older databases."""
    cols = [row[1] for row in conn.execute("PRAGMA table_info(articles)").fetchall()]
    if 'list_price' not in cols:
        conn.execute("ALTER TABLE articles ADD COLUMN list_price REAL NOT NULL DEFAULT 0")
        conn.commit()

    # Ensure app_settings table exists (for databases created before schema update)
    conn.execute("""
        CREATE TABLE IF NOT EXISTS app_settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    conn.execute("INSERT OR IGNORE INTO app_settings (key, value) VALUES ('internal_hourly_rate', '80.0')")
    conn.commit()
