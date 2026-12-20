-- Leksika D1 schema (SQLite).
-- Jalankan dengan: npx wrangler d1 execute leksika-db --file=./schema.sql

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name     TEXT,
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS books (
  id           TEXT PRIMARY KEY,
  title        TEXT NOT NULL,
  author       TEXT NOT NULL,
  description  TEXT,
  category     TEXT,
  sub_category TEXT,
  pdf_url      TEXT,
  pdf_key      TEXT,
  cover_url    TEXT,
  cover_key    TEXT,
  total_pages  INTEGER,
  created_at   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_library (
  user_id    TEXT NOT NULL,
  book_id    TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, book_id)
);

-- read_pages disimpan sebagai JSON array of integer (halaman yang sudah dibuka).
-- pages_read = jumlah halaman unik; remaining_pages = total_pages - pages_read.
CREATE TABLE IF NOT EXISTS reading_progress (
  user_id         TEXT NOT NULL,
  book_id         TEXT NOT NULL,
  last_page       INTEGER NOT NULL DEFAULT 0,
  read_pages      TEXT NOT NULL DEFAULT '[]',
  total_pages     INTEGER,
  pages_read      INTEGER NOT NULL DEFAULT 0,
  remaining_pages INTEGER NOT NULL DEFAULT 0,
  completed       INTEGER NOT NULL DEFAULT 0,
  updated_at      TEXT NOT NULL,
  PRIMARY KEY (user_id, book_id)
);

CREATE INDEX IF NOT EXISTS idx_books_created_at ON books (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_progress_user ON reading_progress (user_id);

CREATE TABLE IF NOT EXISTS libraries (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  city        TEXT,
  address     TEXT,
  hours       TEXT,
  cost        TEXT,
  facilities  TEXT,
  maps_url    TEXT,
  photo_url   TEXT,
  photo_key   TEXT,
  created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bookstores (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  type        TEXT,
  city        TEXT,
  address     TEXT,
  hours       TEXT,
  description TEXT,
  maps_url    TEXT,
  photo_url   TEXT,
  photo_key   TEXT,
  created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS borrowings (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL,
  book_id    TEXT,
  book_title TEXT,
  start_date TEXT,
  end_date   TEXT,
  method     TEXT,
  status     TEXT,
  code       TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS physical_books (
  id              TEXT PRIMARY KEY,
  title           TEXT NOT NULL,
  author          TEXT,
  category        TEXT,
  location        TEXT,
  cover_url       TEXT,
  cover_key       TEXT,
  stock_total     INTEGER NOT NULL DEFAULT 0,
  stock_available INTEGER NOT NULL DEFAULT 0,
  created_at      TEXT NOT NULL,
  updated_at      TEXT
);
