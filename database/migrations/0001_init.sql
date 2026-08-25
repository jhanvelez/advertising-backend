-- =====================================================================
-- 0001_init: IAM (usuarios/sesiones), Devices (venues/pantallas),
--            Advertising (media/campanas)
-- =====================================================================

-- ---------------------------------------------------------------- IAM
CREATE TABLE IF NOT EXISTS users (
  id             UUID PRIMARY KEY,
  email          TEXT        NOT NULL,
  name           TEXT        NOT NULL,
  password_hash  TEXT        NOT NULL,
  role           TEXT        NOT NULL CHECK (role IN ('ADMIN', 'MANAGER', 'VIEWER')),
  status         TEXT        NOT NULL CHECK (status IN ('ACTIVE', 'SUSPENDED')),
  created_at     TIMESTAMPTZ NOT NULL,
  updated_at     TIMESTAMPTZ NOT NULL,
  deleted_at     TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_users_email
  ON users (email) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id          UUID PRIMARY KEY,
  user_id     UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  token_hash  TEXT        NOT NULL UNIQUE,
  user_agent  TEXT,
  expires_at  TIMESTAMPTZ NOT NULL,
  revoked_at  TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS ix_refresh_tokens_user ON refresh_tokens (user_id);

-- ------------------------------------------------------------ DEVICES
CREATE TABLE IF NOT EXISTS venues (
  id         UUID PRIMARY KEY,
  name       TEXT        NOT NULL,
  address    TEXT,
  city       TEXT,
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL,
  deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_venues_name
  ON venues (lower(name)) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS screens (
  id            UUID PRIMARY KEY,
  venue_id      UUID        NOT NULL REFERENCES venues (id) ON DELETE RESTRICT,
  name          TEXT        NOT NULL,
  orientation   TEXT        NOT NULL CHECK (orientation IN ('PORTRAIT', 'LANDSCAPE')),
  width_px      INTEGER     NOT NULL CHECK (width_px > 0),
  height_px     INTEGER     NOT NULL CHECK (height_px > 0),
  status        TEXT        NOT NULL CHECK (status IN ('ACTIVE', 'MAINTENANCE', 'DISABLED')),
  api_key_hash  TEXT        NOT NULL UNIQUE,
  last_seen_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL,
  updated_at    TIMESTAMPTZ NOT NULL,
  deleted_at    TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS ix_screens_venue ON screens (venue_id) WHERE deleted_at IS NULL;

-- -------------------------------------------------------- ADVERTISING
CREATE TABLE IF NOT EXISTS media_assets (
  id               UUID PRIMARY KEY,
  type             TEXT        NOT NULL CHECK (type IN ('IMAGE', 'VIDEO')),
  mime_type        TEXT        NOT NULL,
  original_name    TEXT        NOT NULL,
  storage_key      TEXT        NOT NULL UNIQUE,
  size_bytes       BIGINT      NOT NULL CHECK (size_bytes > 0),
  checksum_sha256  TEXT        NOT NULL,
  duration_seconds INTEGER CHECK (duration_seconds IS NULL OR duration_seconds > 0),
  width_px         INTEGER,
  height_px        INTEGER,
  uploaded_by      UUID REFERENCES users (id) ON DELETE SET NULL,
  created_at       TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS campaigns (
  id                       UUID PRIMARY KEY,
  name                     TEXT        NOT NULL,
  description              TEXT        NOT NULL,
  media_asset_id           UUID        NOT NULL REFERENCES media_assets (id) ON DELETE RESTRICT,
  target_gender            TEXT        NOT NULL CHECK (target_gender IN ('MALE', 'FEMALE', 'ALL')),
  age_groups               TEXT[]      NOT NULL CHECK (array_length(age_groups, 1) > 0),
  starts_at                TIMESTAMPTZ NOT NULL,
  ends_at                  TIMESTAMPTZ NOT NULL,
  status                   TEXT        NOT NULL CHECK (status IN ('DRAFT', 'SCHEDULED', 'ACTIVE', 'PAUSED', 'ARCHIVED')),
  priority                 INTEGER     NOT NULL DEFAULT 0,
  display_duration_seconds INTEGER     NOT NULL CHECK (display_duration_seconds > 0),
  created_by               UUID REFERENCES users (id) ON DELETE SET NULL,
  created_at               TIMESTAMPTZ NOT NULL,
  updated_at               TIMESTAMPTZ NOT NULL,
  deleted_at               TIMESTAMPTZ,
  CONSTRAINT ck_campaigns_window CHECK (ends_at > starts_at)
);

CREATE INDEX IF NOT EXISTS ix_campaigns_availability
  ON campaigns (status, starts_at, ends_at) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS ix_campaigns_media ON campaigns (media_asset_id);

CREATE TABLE IF NOT EXISTS campaign_screens (
  campaign_id UUID NOT NULL REFERENCES campaigns (id) ON DELETE CASCADE,
  screen_id   UUID NOT NULL REFERENCES screens (id) ON DELETE CASCADE,
  PRIMARY KEY (campaign_id, screen_id)
);

CREATE INDEX IF NOT EXISTS ix_campaign_screens_screen ON campaign_screens (screen_id);
