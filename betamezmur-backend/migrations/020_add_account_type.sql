
BEGIN;

-- Add account_type without assigning potentially incorrect defaults.
ALTER TABLE users
ADD COLUMN account_type VARCHAR(20);

-- Existing administrative accounts.
UPDATE users u
SET account_type = 'ADMIN'
FROM roles r
WHERE r.id = u.role_id
  AND r.name IN (
    'SUPER_ADMIN',
    'ADMIN',
    'LANGUAGE_ADMIN',
    'MINOR_ADMIN'
  );

-- Existing Flutter mobile account.
UPDATE users u
SET account_type = 'MOBILE'
FROM roles r
WHERE r.id = u.role_id
  AND r.name = 'ORDINARY_USER'
  AND u.phone_number IS NOT NULL;

-- Stop if any existing account could not be classified safely.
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
