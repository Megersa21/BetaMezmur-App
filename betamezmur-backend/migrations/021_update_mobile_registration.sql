
-- ======================================================
-- BetaMezmur Migration 021
-- Simple password-free mobile registration and recovery
-- Preserve admin authentication requirements.
-- ======================================================


-- 1. Allow password-free MOBILE accounts.
-- ADMIN accounts still require passwords.
ALTER TABLE users
ALTER COLUMN password_hash DROP NOT NULL;

-- 2. Remove global email uniqueness.
ALTER TABLE users
DROP CONSTRAINT IF EXISTS users_email_unique;

-- 3. Enforce email uniqueness for ADMIN accounts only.
DROP INDEX IF EXISTS users_admin_email_unique;

CREATE UNIQUE INDEX users_admin_email_unique
ON users (LOWER(email))
WHERE account_type = 'ADMIN'
  AND email IS NOT NULL;

-- 4. Remove global phone uniqueness.
DROP INDEX IF EXISTS users_phone_number_unique;

-- 5. Enforce unique phone numbers for MOBILE accounts.
CREATE UNIQUE INDEX users_mobile_phone_unique
ON users (phone_number)
WHERE account_type = 'MOBILE'
  AND phone_number IS NOT NULL;

-- 6. ADMIN accounts require email and password.
ALTER TABLE users
DROP CONSTRAINT IF EXISTS users_admin_credentials_required;

ALTER TABLE users
ADD CONSTRAINT users_admin_credentials_required
CHECK (
    account_type <> 'ADMIN'
    OR (
        email IS NOT NULL
        AND password_hash IS NOT NULL
    )
);

-- 7. MOBILE accounts require phone numbers.
ALTER TABLE users
DROP CONSTRAINT IF EXISTS users_mobile_phone_required;

ALTER TABLE users
ADD CONSTRAINT users_mobile_phone_required
CHECK (
    account_type <> 'MOBILE'
    OR phone_number IS NOT NULL
);

