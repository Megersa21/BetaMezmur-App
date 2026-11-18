
-- BetaMezmur migration 014
-- Add language-scoped category assignments for Minor Admins.

-- Required for the composite foreign key below.
ALTER TABLE minor_admins
ADD CONSTRAINT minor_admins_user_language_unique
UNIQUE (user_id, language_id);

CREATE TABLE minor_admin_categories (
    user_id BIGINT NOT NULL,
    category_id BIGINT NOT NULL,
    language_id BIGINT NOT NULL,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT minor_admin_categories_pkey
        PRIMARY KEY (user_id, category_id),

    CONSTRAINT minor_admin_categories_minor_admin_fk
        FOREIGN KEY (user_id, language_id)
        REFERENCES minor_admins (user_id, language_id)
        ON DELETE CASCADE,

    CONSTRAINT minor_admin_categories_translation_fk
        FOREIGN KEY (category_id, language_id)
        REFERENCES category_translations (category_id, language_id)
        ON DELETE CASCADE
);

CREATE INDEX minor_admin_categories_category_idx
ON minor_admin_categories (category_id);
