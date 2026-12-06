-- SplitCraft D1 schema — 0001_init.sql
-- D1: omnilert-framer-db (3150076f-16df-4a14-aa2b-558edf2c0e02)
-- Stats are keyed by experiment ID (NOT page) so one experiment dropped on
-- multiple pages aggregates cross-page (v1 cross-page shared-component test).
-- Minimal indexes: each index multiplies D1 writes (free tier: 100k writes/day).

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,          -- project slug, e.g. the Framer project id or domain-derived id
  domain TEXT NOT NULL UNIQUE,  -- primary custom domain, or *.framer.website host
  plan TEXT NOT NULL DEFAULT 'free',  -- free | site | agency
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS experiments (
  id TEXT PRIMARY KEY,          -- experiment id, e.g. "exp_..." chosen in the plugin
  project_id TEXT NOT NULL,
  name TEXT,
  status TEXT NOT NULL DEFAULT 'active',  -- active | paused | promoted
  split_b REAL NOT NULL DEFAULT 0.5,      -- traffic share for variant B (0..1)
  goal TEXT NOT NULL DEFAULT 'click',     -- click | form | url
  utm_rule TEXT,                          -- optional JSON: {"utm_campaign":"..."} show B to campaign
  created_at INTEGER NOT NULL
);

-- Compact daily counters. One row per (experiment, variant, day).
-- All event ingestion is an atomic INSERT ... ON CONFLICT DO UPDATE upsert.
CREATE TABLE IF NOT EXISTS variant_daily_stats (
  experiment_id TEXT NOT NULL,
  variant TEXT NOT NULL CHECK (variant IN ('A','B')),
  day TEXT NOT NULL,            -- YYYY-MM-DD (UTC)
  impressions INTEGER NOT NULL DEFAULT 0,
  conversions INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (experiment_id, variant, day)
);

CREATE TABLE IF NOT EXISTS licenses (
  key_id TEXT PRIMARY KEY,      -- Polar license key id (never the raw key string)
  benefit_id TEXT NOT NULL,     -- maps to tier via POLAR config
  tier TEXT NOT NULL,           -- site | agency
  status TEXT NOT NULL,         -- granted | revoked
  domain TEXT,                  -- primary bound domain (site tier: exactly 1)
  activated_at INTEGER,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS domain_bindings (
  domain TEXT PRIMARY KEY,      -- lowercase host, no scheme/port
  tier TEXT NOT NULL,           -- site | agency
  license_key_id TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS share_reports (
  token TEXT PRIMARY KEY,       -- random share token, /report/:token
  experiment_id TEXT NOT NULL,
  white_label INTEGER NOT NULL DEFAULT 0,  -- 1 = agency white-label (zero SplitCraft branding)
  created_at INTEGER NOT NULL,
  expires_at INTEGER            -- NULL = never expires
);

-- Single extra index: trend queries filter by experiment + day range.
CREATE INDEX IF NOT EXISTS idx_stats_exp_day ON variant_daily_stats(experiment_id, day);
