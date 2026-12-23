-- D1 SQLite schema for the serverless resume visitor counter
CREATE TABLE IF NOT EXISTS visits (
  page TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO visits (page, count, updated_at)
VALUES ('resume', 0, datetime('now'));
