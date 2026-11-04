-- BetaMezmur migration 004
-- Correct the Amharic native language name.

UPDATE languages
SET native_name = U&'\12A0\121B\122D\129B',
    updated_at = NOW()
WHERE code = 'am';