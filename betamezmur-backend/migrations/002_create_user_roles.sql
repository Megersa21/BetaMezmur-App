-- BetaMezmur migration 002
-- Creates the role-based access control foundation.

CREATE TABLE roles (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(30) NOT NULL UNIQUE,
    description VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT roles_name_check CHECK (
        name IN (
            'SUPER_ADMIN',
            'LANGUAGE_ADMIN',
            'MINOR_ADMIN',
            'ORDINARY_USER'
        )
    )
);

-- Insert the four supported roles.
INSERT INTO roles (name, description)
VALUES
    ('SUPER_ADMIN', 'Full control over the BetaMezmur platform'),
    ('LANGUAGE_ADMIN', 'Manages assigned languages and their hymns'),
    ('MINOR_ADMIN', 'Handles assigned administrative responsibilities'),
    ('ORDINARY_USER', 'Standard registered application user');

-- Add role reference to users.
ALTER TABLE users
ADD COLUMN role_id BIGINT;

-- Existing users become ordinary users by default.
UPDATE users
SET role_id = (
    SELECT id
    FROM roles
    WHERE name = 'ORDINARY_USER'
);

-- Require every user to have a valid role.
ALTER TABLE users
ALTER COLUMN role_id SET NOT NULL;

ALTER TABLE users
ADD CONSTRAINT users_role_id_fk
FOREIGN KEY (role_id)
REFERENCES roles(id)
ON DELETE RESTRICT;

CREATE INDEX idx_users_role_id ON users(role_id);