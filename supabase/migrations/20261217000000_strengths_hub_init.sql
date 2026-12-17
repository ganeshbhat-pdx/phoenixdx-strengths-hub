-- PhoenixDX Strengths Hub: initial schema.
-- The app also runs these statements (idempotently) on first start, see lib/db.ts,
-- so a fresh project works without running migrations. Keep the two in step.

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  is_admin BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS employees (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT '',
  team TEXT NOT NULL DEFAULT '',
  test_date TEXT,
  ranking JSONB NOT NULL,
  report_file TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- The hub talks to Postgres directly from its server, never through Supabase's public Data API.
-- Row Level Security with no policies means the public API can read nothing.
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;

-- Private bucket for uploaded reports (15 MB PDFs only).
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('reports', 'reports', FALSE, 15728640, ARRAY['application/pdf'])
ON CONFLICT (id) DO NOTHING;
