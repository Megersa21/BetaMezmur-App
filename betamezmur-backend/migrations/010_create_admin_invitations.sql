-- Secure invitations for Language Admins and Minor Admins.

CREATE TABLE admin_invitations (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    email VARCHAR(255) NOT NULL,
    role_id BIGINT NOT NULL REFERENCES roles(id),
    language_id BIGINT NOT NULL REFERENCES languages(id),

    invited_by_user_id BIGINT NOT NULL REFERENCES users(id),
    accepted_user_id BIGINT REFERENCES users(id),

    token_hash CHAR(64) NOT NULL UNIQUE,

    expires_at TIMESTAMPTZ NOT NULL,
    accepted_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT admin_invitations_valid_expiry
        CHECK (expires_at > created_at),

    CONSTRAINT admin_invitations_acceptance_consistency
        CHECK (
            (accepted_at IS NULL AND accepted_user_id IS NULL)
            OR
            (accepted_at IS NOT NULL AND accepted_user_id IS NOT NULL)
        ),

    CONSTRAINT admin_invitations_single_resolution
        CHECK (accepted_at IS NULL OR revoked_at IS NULL)
);

-- Prevent duplicate unresolved invitations for the same email.
CREATE UNIQUE INDEX idx_admin_invitations_pending_email
    ON admin_invitations (LOWER(email))
    WHERE accepted_at IS NULL
      AND revoked_at IS NULL;

CREATE INDEX idx_admin_invitations_invited_by
    ON admin_invitations (invited_by_user_id);

CREATE INDEX idx_admin_invitations_expires_at
    ON admin_invitations (expires_at);

-- Associate each Minor Admin with one assigned language.
CREATE TABLE minor_admins (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id BIGINT NOT NULL UNIQUE REFERENCES users(id)
        ON DELETE CASCADE,

    language_id BIGINT NOT NULL REFERENCES languages(id),

    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_minor_admins_language_id
    ON minor_admins (language_id);