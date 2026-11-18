-- BetaMezmur migration 015
-- Adds the ADMIN role.

-- Update the existing role constraint.
ALTER TABLE roles
DROP CONSTRAINT IF EXISTS roles_name_check;

ALTER TABLE roles
ADD CONSTRAINT roles_name_check
CHECK (
    name IN (
        'SUPER_ADMIN',
        'ADMIN',
        'LANGUAGE_ADMIN',
        'MINOR_ADMIN',
        'ORDINARY_USER'
    )
);

-- Insert ADMIN without creating duplicates.
INSERT INTO roles (name, description)
VALUES (
    'ADMIN',
    'Full operational administration without user deletion, suspension, or role changes'
)
ON CONFLICT (name) DO NOTHING;