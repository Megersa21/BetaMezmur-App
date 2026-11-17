-- BetaMezmur migration 013
-- Add pending status for admin registration approval.

ALTER TABLE users
DROP CONSTRAINT IF EXISTS users_status_check;

ALTER TABLE users
ADD CONSTRAINT users_status_check
CHECK (status IN ('PENDING', 'ACTIVE', 'INACTIVE', 'SUSPENDED'));
