
-- BetaMezmur migration 007
-- Adds secure, persistent refresh-token session management.
-- Supports multiple devices per user and token rotation.

CREATE TABLE refresh_token_sessions (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id BIGINT NOT NULL,

    -- SHA-256 hash of the refresh token. Never store raw tokens.
    token_hash CHAR(64) NOT NULL UNIQUE,

    -- Groups rotated tokens belonging to the same login session.
    token_family UUID NOT NULL,

    expires_at TIMESTAMPTZ NOT NULL,

    last_used_at TIMESTAMPTZ,

    revoked_at TIMESTAMPTZ,

    revocation_reason VARCHAR(100),

    replaced_by_session_id BIGINT,

    user_agent TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT refresh_sessions_user_fk
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT refresh_sessions_replacement_fk
        FOREIGN KEY (replaced_by_session_id)
        REFERENCES refresh_token_sessions(id)
        ON DELETE SET NULL,

    CONSTRAINT refresh_sessions_token_hash_check
        CHECK (token_hash ~ '^[a-f0-9]{64}$'),

    CONSTRAINT refresh_sessions_expiry_check
        CHECK (expires_at > created_at)
);

-- Efficiently retrieve a user's active sessions.
CREATE INDEX idx_refresh_sessions_user_active
ON refresh_token_sessions(user_id, expires_at)
WHERE revoked_at IS NULL;

-- Efficiently find expired sessions for cleanup.
CREATE INDEX idx_refresh_sessions_expiry
ON refresh_token_sessions(expires_at);

-- Detect token reuse within a session family.
CREATE INDEX idx_refresh_sessions_token_family
ON refresh_token_sessions(token_family);
