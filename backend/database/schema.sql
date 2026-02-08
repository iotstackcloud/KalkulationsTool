CREATE TABLE IF NOT EXISTS price_lists (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    filename TEXT NOT NULL,
    discount_percent REAL NOT NULL DEFAULT 0,
    additional_discount_percent REAL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS price_list_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    price_list_id INTEGER NOT NULL,
    article_number TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    list_price REAL NOT NULL DEFAULT 0,
    ek REAL NOT NULL DEFAULT 0,
    FOREIGN KEY (price_list_id) REFERENCES price_lists(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_price_list_items_price_list_id ON price_list_items(price_list_id);
CREATE INDEX IF NOT EXISTS idx_price_list_items_article_number ON price_list_items(article_number);

CREATE TABLE IF NOT EXISTS articles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    article_number TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL DEFAULT '',
    list_price REAL NOT NULL DEFAULT 0,
    ek REAL NOT NULL DEFAULT 0,
    price_list_id INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (price_list_id) REFERENCES price_lists(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_articles_article_number ON articles(article_number);

CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    customer TEXT NOT NULL DEFAULT '',
    default_hourly_rate REAL NOT NULL DEFAULT 120.0,
    default_surcharge REAL NOT NULL DEFAULT 1.0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS titles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    position INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_titles_project_id ON titles(project_id);

CREATE TABLE IF NOT EXISTS line_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title_id INTEGER NOT NULL,
    article_number TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    quantity REAL NOT NULL DEFAULT 1,
    ek REAL NOT NULL DEFAULT 0,
    surcharge REAL NOT NULL DEFAULT 1.0,
    time_minutes REAL NOT NULL DEFAULT 0,
    hourly_rate REAL NOT NULL DEFAULT 120.0,
    position INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (title_id) REFERENCES titles(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_line_items_title_id ON line_items(title_id);

CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
INSERT OR IGNORE INTO app_settings (key, value) VALUES ('internal_hourly_rate', '80.0');
