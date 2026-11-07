-- BetaMezmur migration 009
-- Creates anonymous mobile users for application usage tracking.

CREATE TABLE anonymous_users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    anonymous_id UUID NOT NULL UNIQUE,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_anonymous_users_created_at
    ON anonymous_users(created_at);

CREATE INDEX idx_anonymous_users_last_seen_at
    ON anonymous_users(last_seen_at);
