
BEGIN;

-- ======================================================
-- 1. UPDATE SUPPORTED ROLE CONSTRAINT
-- ======================================================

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
        'ORDINARY_USER',
        'USER'
    )
);

-- ======================================================
-- 2. INSERT MOBILE USER ROLE
-- ======================================================

INSERT INTO roles (name, description)
VALUES (
    'USER',
    'Standard registered BetaMezmur mobile application user'
)
ON CONFLICT (name) DO NOTHING;

-- Update the description of ordinary users.
UPDATE roles
SET description = 'Admin applicant awaiting approval'
WHERE name = 'ORDINARY_USER';

-- ======================================================
-- 3. ADD ACCOUNT TYPE
-- ======================================================

ALTER TABLE users
ADD COLUMN account_type VARCHAR(20);

-- ======================================================
-- 4. CLASSIFY EXISTING ACCOUNTS
-- ======================================================

-- Existing mobile users with phone numbers:
-- Convert ORDINARY_USER to USER and classify as MOBILE.

UPDATE users u
SET
    account_type = 'MOBILE',
    role_id = (
        SELECT id
        FROM roles
        WHERE name = 'USER'
    )
FROM roles r
WHERE r.id = u.role_id
  AND r.name = 'ORDINARY_USER'
  AND u.phone_number IS NOT NULL;

-- Existing administrative roles remain ADMIN.
UPDATE users u
SET account_type = 'ADMIN'
FROM roles r
WHERE r.id = u.role_id
  AND r.name IN (
      'SUPER_ADMIN',
      'ADMIN',
      'LANGUAGE_ADMIN',
      'MINOR_ADMIN',
      'ORDINARY_USER'
  )
  AND u.account_type IS NULL;

-- Any existing USER role belongs to the mobile application.
UPDATE users u
SET account_type = 'MOBILE'
FROM roles r
WHERE r.id = u.role_id
  AND r.name = 'USER'
  AND u.account_type IS NULL;

-- ======================================================
-- 5. VALIDATE CLASSIFICATION
-- ======================================================

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM users
        WHERE account_type IS NULL
    ) THEN
        RAISE EXCEPTION
            'Account classification incomplete. Review users with NULL account_type.';
    END IF;
END
$$;

-- ======================================================
-- 6. ADD ACCOUNT TYPE CONSTRAINTS AND INDEXES
-- ======================================================

ALTER TABLE users
ALTER COLUMN account_type SET NOT NULL;

ALTER TABLE users
ADD CONSTRAINT users_account_type_check
CHECK (account_type IN ('ADMIN', 'MOBILE'));

CREATE INDEX idx_users_account_type
ON users(account_type);

CREATE INDEX idx_users_account_type_status
ON users(account_type, status);

COMMIT;
