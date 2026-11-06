
-- BetaMezmur migration 008
-- Adds language-independent hymn categories and localized category names.
-- Allows each hymn to belong to multiple categories.

-- ======================================================
-- CATEGORIES
-- ======================================================

CREATE TABLE categories (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    -- Stable identifier, for example: worship, praise, prayer.
    slug VARCHAR(100) NOT NULL UNIQUE,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT categories_slug_check
        CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

-- ======================================================
-- CATEGORY TRANSLATIONS
-- ======================================================

CREATE TABLE category_translations (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    category_id BIGINT NOT NULL,

    language_id BIGINT NOT NULL,

    name VARCHAR(150) NOT NULL,

    description TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT category_translations_category_fk
        FOREIGN KEY (category_id)
        REFERENCES categories(id)
        ON DELETE CASCADE,

    CONSTRAINT category_translations_language_fk
        FOREIGN KEY (language_id)
        REFERENCES languages(id)
        ON DELETE RESTRICT,

    CONSTRAINT category_translations_name_check
        CHECK (LENGTH(TRIM(name)) > 0),

    CONSTRAINT category_translations_unique
        UNIQUE (category_id, language_id),

    CONSTRAINT category_translations_id_language_unique
        UNIQUE (id, language_id)
);

CREATE INDEX idx_category_translations_language
ON category_translations(language_id);

-- ======================================================
-- HYMN CATEGORIES
-- ======================================================

CREATE TABLE hymn_categories (
    hymn_id BIGINT NOT NULL,

    category_id BIGINT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (hymn_id, category_id),

    CONSTRAINT hymn_categories_hymn_fk
        FOREIGN KEY (hymn_id)
        REFERENCES hymns(id)
        ON DELETE CASCADE,

    CONSTRAINT hymn_categories_category_fk
        FOREIGN KEY (category_id)
        REFERENCES categories(id)
        ON DELETE RESTRICT
);

CREATE INDEX idx_hymn_categories_category
ON hymn_categories(category_id);
