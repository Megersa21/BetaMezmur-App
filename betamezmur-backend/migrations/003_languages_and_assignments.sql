-- BetaMezmur migration 003
-- Creates supported languages and language administrator assignments.

CREATE TABLE languages (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    native_name VARCHAR(100) NOT NULL,
    code VARCHAR(10) NOT NULL UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Initial supported languages.
INSERT INTO languages (name, native_name, code)
VALUES
    ('Amharic', U&'\12A0\12DB\122D\129B', 'am'),
    ('Afaan Oromoo', 'Afaan Oromoo', 'om'),
    ('English', 'English', 'en');

-- Connect language administrators to their assigned languages.
CREATE TABLE language_admins (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL,
    language_id BIGINT NOT NULL,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT language_admins_user_fk
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT language_admins_language_fk
        FOREIGN KEY (language_id)
        REFERENCES languages(id)
        ON DELETE CASCADE,

    CONSTRAINT language_admins_unique_assignment
        UNIQUE (user_id, language_id)
);

CREATE INDEX idx_language_admins_user_id
    ON language_admins(user_id);

CREATE INDEX idx_language_admins_language_id
    ON language_admins(language_id);