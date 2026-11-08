-- BetaMezmur migration 011
-- Adds secure, single-use password-reset token management.

CREATE TABLE password_reset_tokens (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id BIGINT NOT NULL,

    -- Store only the SHA-256 hash, never the raw reset token.
    token_hash CHAR(64) NOT NULL UNIQUE,

    expires_at TIMESTAMPTZ NOT NULL,

    used_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT password_reset_tokens_user_fk
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT password_reset_tokens_hash_check
        CHECK (token_hash ~ '^[a-f0-9]{64}$'),

    CONSTRAINT password_reset_tokens_expiry_check
        CHECK (expires_at > created_at)
);

-- Efficiently retrieve unused tokens belonging to a user.
CREATE INDEX idx_password_reset_tokens_user_active
ON password_reset_tokens(user_id, expires_at)
WHERE used_at IS NULL;

-- Efficiently find tokens by their hash.
CREATE INDEX idx_password_reset_tokens_hash
ON password_reset_tokens(token_hash);

-- Efficiently identify expired tokens for cleanup.
CREATE INDEX idx_password_reset_tokens_expiry
ON password_reset_tokens(expires_at);