-- Enable pgvector extension (ready for your RAG implementation)
-- CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username VARCHAR(15) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Prevents duplicate usernames that only differ by uppercase/lowercase
CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower_idx ON users (LOWER(username));

CREATE TABLE IF NOT EXISTS refresh_tokens (
  token_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS refresh_tokens_user_id_idx ON refresh_tokens (user_id);

-- 1. Regional highway stretches (seeded once)
CREATE TABLE IF NOT EXISTS corridors (
    id              SERIAL PRIMARY KEY,
    slug            TEXT UNIQUE NOT NULL,           -- e.g. 'nh44-jammu-srinagar'
    name            TEXT NOT NULL,                  -- e.g. 'NH-44 Jammu - Srinagar'
    cache_ttl_mins  INT NOT NULL DEFAULT 120,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE
);

-- 2. Known highway stops along a corridor (seeded once; READ-only on client GPS lookup)
CREATE TABLE IF NOT EXISTS waypoints (
    id              SERIAL PRIMARY KEY,
    corridor_id     INT NOT NULL REFERENCES corridors(id) ON DELETE CASCADE,
    name            TEXT NOT NULL,
    slug            TEXT NOT NULL,
    lat             DOUBLE PRECISION NOT NULL,
    lng             DOUBLE PRECISION NOT NULL,
    km_marker       NUMERIC(6, 2) NOT NULL,
    UNIQUE (corridor_id, slug),
    UNIQUE (corridor_id, km_marker)
);

-- 3. Cached Search Grounding summary per corridor (1 row = 1 API fetch)
CREATE TABLE IF NOT EXISTS corridor_snapshots (
    id                    BIGSERIAL PRIMARY KEY,
    corridor_id           INT NOT NULL REFERENCES corridors(id) ON DELETE CASCADE,
    overall_status        TEXT NOT NULL CHECK (overall_status IN ('OPEN', 'SLOW', 'ONE_WAY', 'CLOSED', 'UNKNOWN')),
    summary               TEXT NOT NULL,
    advisory_json         JSONB NOT NULL DEFAULT '{}'::jsonb,
    fetched_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at            TIMESTAMPTZ NOT NULL,
    confidence_score      SMALLINT CHECK (confidence_score BETWEEN 0 AND 100),
    source_freshness_mins INT
);

-- 4. Individual alerts tied to a snapshot and a km range
CREATE TABLE IF NOT EXISTS route_alerts (
    id                BIGSERIAL PRIMARY KEY,
    snapshot_id       BIGINT NOT NULL REFERENCES corridor_snapshots(id) ON DELETE CASCADE,
    corridor_id       INT NOT NULL REFERENCES corridors(id) ON DELETE CASCADE,
    start_km          NUMERIC(6, 2) NOT NULL,
    end_km            NUMERIC(6, 2) NOT NULL,
    severity          TEXT NOT NULL CHECK (severity IN ('INFO', 'CAUTION', 'WARNING', 'CRITICAL')),
    title             TEXT NOT NULL,
    description       TEXT NOT NULL,
    source_name       TEXT,
    source_url        TEXT,
    reported_at       TIMESTAMPTZ,
    confidence_score  SMALLINT CHECK (confidence_score BETWEEN 0 AND 100),
    CHECK (start_km <= end_km)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_snapshots_corridor_latest
    ON corridor_snapshots (corridor_id, fetched_at DESC);

CREATE INDEX IF NOT EXISTS idx_alerts_snapshot_range
    ON route_alerts (snapshot_id, start_km, end_km);



BEGIN;

-- 1. Insert the NH-44 corridor (60-min default TTL for mountain terrain)
INSERT INTO corridors (slug, name, cache_ttl_mins, is_active)
VALUES ('nh44-jammu-srinagar', 'NH-44 Jammu - Srinagar', 60, TRUE)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    cache_ttl_mins = EXCLUDED.cache_ttl_mins,
    is_active = EXCLUDED.is_active;

-- 2. Insert ordered highway waypoints along NH-44 (Jammu -> Srinagar)
WITH nh44 AS (
    SELECT id FROM corridors WHERE slug = 'nh44-jammu-srinagar'
)
INSERT INTO waypoints (corridor_id, name, slug, lat, lng, km_marker)
SELECT
    nh44.id,
    v.name,
    v.slug,
    v.lat,
    v.lng,
    v.km_marker
FROM nh44
CROSS JOIN (VALUES
    ('Jammu',         'jammu',         32.7266, 74.8570,   0.00),
    ('Nagrota',       'nagrota',       32.7878, 74.9163,  14.00),
    ('Jhajjar Kotli', 'jhajjar-kotli', 32.8935, 74.9617,  34.00),
    ('Udhampur',      'udhampur',      32.9160, 75.1416,  65.00),
    ('Jakheni',       'jakheni',       32.9317, 75.1619,  69.00),
    ('Chenani',       'chenani',       33.0391, 75.2804,  90.00),
    ('Nashri Tunnel', 'nashri-tunnel', 33.1128, 75.3189,  99.00),
    ('Patnitop',      'patnitop',      33.0819, 75.3358, 112.00),
    ('Batote',        'batote',        33.1200, 75.3243, 118.00),
    ('Ramban',        'ramban',        33.2450, 75.2435, 145.00),
    ('Ramsu',         'ramsu',         33.3375, 75.1972, 168.00),
    ('Banihal',       'banihal',       33.4375, 75.1945, 185.00),
    ('Qazigund',      'qazigund',      33.5867, 75.1636, 205.00),
    ('Anantnag',      'anantnag',      33.7311, 75.1487, 228.00),
    ('Awantipora',    'awantipora',    33.9209, 75.0124, 245.00),
    ('Pampore',       'pampore',       34.0059, 74.9255, 258.00),
    ('Srinagar',      'srinagar',      34.0837, 74.7973, 270.00)
) AS v(name, slug, lat, lng, km_marker)
ON CONFLICT (corridor_id, slug) DO UPDATE SET
    name = EXCLUDED.name,
    lat = EXCLUDED.lat,
    lng = EXCLUDED.lng,
    km_marker = EXCLUDED.km_marker;

COMMIT;