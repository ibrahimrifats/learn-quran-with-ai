-- Noor Mobile Local SQLite Schema (v1)
--
-- Shared contract for iOS (GRDB) and Android (Room).
-- Migrations are append-only: never edit v1 after shipping; add v2, v3, ...
--
-- Two SQLite files live in Application Support / app files directory:
--   1. noor-user.sqlite  — reader's own data (INCLUDED in device backup)
--   2. noor-state.sqlite — download progress & sync outbox (EXCLUDED from backup)


-- ===========================================================================
-- FILE 1: noor-user.sqlite (backed up)
-- ===========================================================================

CREATE TABLE IF NOT EXISTS bookmarks (
  surah INTEGER NOT NULL CHECK (surah BETWEEN 1 AND 114),
  ayah INTEGER NOT NULL CHECK (ayah >= 1),
  note TEXT,
  created_at TEXT NOT NULL,
  PRIMARY KEY (surah, ayah)
);

CREATE INDEX IF NOT EXISTS bookmarks_created_at_idx
  ON bookmarks (created_at DESC);

CREATE TABLE IF NOT EXISTS likes (
  surah INTEGER NOT NULL CHECK (surah BETWEEN 1 AND 114),
  ayah INTEGER NOT NULL CHECK (ayah >= 1),
  created_at TEXT NOT NULL,
  PRIMARY KEY (surah, ayah)
);

CREATE INDEX IF NOT EXISTS likes_created_at_idx
  ON likes (created_at DESC);

CREATE TABLE IF NOT EXISTS reel_saves (
  card_id TEXT NOT NULL PRIMARY KEY,
  surah INTEGER NOT NULL CHECK (surah BETWEEN 1 AND 114),
  ayah INTEGER NOT NULL CHECK (ayah >= 1),
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS reel_saves_created_at_idx
  ON reel_saves (created_at DESC);

CREATE TABLE IF NOT EXISTS activity_days (
  day TEXT NOT NULL PRIMARY KEY, -- local calendar day (yyyy-MM-dd)
  minutes INTEGER NOT NULL DEFAULT 0 CHECK (minutes >= 0 AND minutes <= 1440),
  ayat_read INTEGER NOT NULL DEFAULT 0 CHECK (ayat_read >= 0 AND ayat_read <= 10000),
  practice_sessions INTEGER NOT NULL DEFAULT 0 CHECK (practice_sessions >= 0 AND practice_sessions <= 1000),
  read_sec INTEGER NOT NULL DEFAULT 0 CHECK (read_sec >= 0 AND read_sec <= 86400),       -- added in v2
  rewarded_ayat INTEGER NOT NULL DEFAULT 0 CHECK (rewarded_ayat >= 0 AND rewarded_ayat <= 1000), -- added in v2
  updated_at TEXT NOT NULL,
  dirty INTEGER NOT NULL DEFAULT 1 CHECK (dirty IN (0, 1))
);

CREATE INDEX IF NOT EXISTS activity_days_dirty_idx
  ON activity_days (dirty) WHERE dirty = 1;

-- Added in v2: distinct global ayah indices (0..6235) read per local day; pruned after 3 days.
CREATE TABLE IF NOT EXISTS activity_ayat (
  day TEXT NOT NULL,
  ayah INTEGER NOT NULL CHECK (ayah BETWEEN 0 AND 6235),
  PRIMARY KEY (day, ayah)
);


-- ===========================================================================
-- FILE 2: noor-state.sqlite (excluded from device backup)
-- ===========================================================================

CREATE TABLE IF NOT EXISTS downloads (
  pack_id TEXT NOT NULL PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('translation', 'gloss', 'tafseer', 'audio')),
  version TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('queued', 'downloading', 'paused', 'installed', 'failed')),
  completed_files INTEGER NOT NULL DEFAULT 0 CHECK (completed_files >= 0),
  total_files INTEGER NOT NULL DEFAULT 0 CHECK (total_files >= 0),
  downloaded_bytes INTEGER NOT NULL DEFAULT 0 CHECK (downloaded_bytes >= 0),
  total_bytes INTEGER,
  resume_data BLOB,
  error_message TEXT,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS downloads_kind_status_idx
  ON downloads (kind, status);

CREATE TABLE IF NOT EXISTS sync_outbox (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity TEXT NOT NULL CHECK (entity IN ('profile', 'activity', 'ramadan')),
  payload_json TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  next_retry_at TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS sync_outbox_next_retry_idx
  ON sync_outbox (next_retry_at);
