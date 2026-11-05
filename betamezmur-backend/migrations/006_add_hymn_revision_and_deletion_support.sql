
-- Migration 006
-- Add hymn soft deletion and translation revision history.
--
-- Important:
-- hymn_translations remains the parent record.
-- hymn_translation_revisions stores the individual versions.
-- The published revision remains available while a newer revision
-- is being edited or reviewed.


-- 1. Add soft deletion support to hymns.

ALTER TABLE hymns
    ADD COLUMN deleted_at TIMESTAMPTZ,
    ADD COLUMN deleted_by BIGINT,
    ADD COLUMN deletion_reason TEXT;

ALTER TABLE hymns
    ADD CONSTRAINT hymns_deleted_by_fk
    FOREIGN KEY (deleted_by)
    REFERENCES users(id)
    ON DELETE RESTRICT;

CREATE INDEX idx_hymns_deleted_at
    ON hymns(deleted_at);


-- 2. Add composite uniqueness to support safe revision relationships.

ALTER TABLE hymn_translations
    ADD CONSTRAINT hymn_translations_id_language_unique
    UNIQUE (id, language_id);


-- 3. Create translation revision history.

CREATE TABLE hymn_translation_revisions (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    translation_id BIGINT NOT NULL,
    language_id BIGINT NOT NULL,

    revision_number INTEGER NOT NULL
        CHECK (revision_number > 0),

    title VARCHAR(255) NOT NULL,
    lyrics TEXT NOT NULL,

    lyrics_hash CHAR(64) NOT NULL
        CHECK (lyrics_hash ~ '^[a-f0-9]{64}$'),

    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
        CHECK (
            status IN ('DRAFT', 'PENDING', 'APPROVED', 'REJECTED')
        ),

    -- Active duplicate-check candidate.
    -- Rejected historical revisions are not active candidates.
    is_current_submission BOOLEAN NOT NULL DEFAULT TRUE,

    -- Only the currently published revision is TRUE.
    is_published BOOLEAN NOT NULL DEFAULT FALSE,

    created_by BIGINT NOT NULL,
    reviewed_by BIGINT,
    reviewed_at TIMESTAMPTZ,
    review_notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT hymn_revisions_translation_language_fk
        FOREIGN KEY (translation_id, language_id)
        REFERENCES hymn_translations(id, language_id)
        ON DELETE CASCADE,

    CONSTRAINT hymn_revisions_created_by_fk
        FOREIGN KEY (created_by)
        REFERENCES users(id)
        ON DELETE RESTRICT,

    CONSTRAINT hymn_revisions_reviewed_by_fk
        FOREIGN KEY (reviewed_by)
        REFERENCES users(id)
        ON DELETE RESTRICT,

    CONSTRAINT hymn_revisions_number_unique
        UNIQUE (translation_id, revision_number),

    CONSTRAINT hymn_revisions_id_translation_unique
        UNIQUE (id, translation_id),

    CONSTRAINT hymn_revision_published_status_check
        CHECK (
            is_published = FALSE
            OR status = 'APPROVED'
        ),

    CONSTRAINT hymn_revision_current_status_check
        CHECK (
            is_current_submission = FALSE
            OR status IN ('DRAFT', 'PENDING', 'APPROVED')


  )
  );


-- 4. Add revision pointers to the parent translation.

ALTER TABLE hymn_translations
    ADD COLUMN current_revision_id BIGINT,
    ADD COLUMN published_revision_id BIGINT;


-- 5. Backfill existing translations as revision 1.
-- Existing approved translations become published revisions.
-- Existing rejected translations remain historical, not active candidates.

INSERT INTO hymn_translation_revisions (
    translation_id,
    language_id,
    revision_number,
    title,
    lyrics,
    lyrics_hash,
    status,
    is_current_submission,
    is_published,
    created_by,
    reviewed_by,
    reviewed_at,
    review_notes,
    created_at,
    updated_at
)
SELECT
    id,
    language_id,
    1,
    title,
    lyrics,
    lyrics_hash,
    status,
    status <> 'REJECTED',
    status = 'APPROVED',
    created_by,
    reviewed_by,
    reviewed_at,
    review_notes,
    created_at,
    updated_at
FROM hymn_translations;


-- 6. Set the revision pointers for existing translations.

UPDATE hymn_translations AS translation
SET
    current_revision_id = revision.id,
    published_revision_id = CASE
        WHEN revision.status = 'APPROVED' THEN revision.id
        ELSE NULL
    END
FROM hymn_translation_revisions AS revision
WHERE revision.translation_id = translation.id
  AND revision.revision_number = 1;


-- 7. Ensure revision pointers belong to the correct translation.

ALTER TABLE hymn_translations
    ADD CONSTRAINT hymn_translations_current_revision_fk
    FOREIGN KEY (current_revision_id, id)
    REFERENCES hymn_translation_revisions(id, translation_id)
    ON DELETE RESTRICT,

    ADD CONSTRAINT hymn_translations_published_revision_fk
    FOREIGN KEY (published_revision_id, id)
    REFERENCES hymn_translation_revisions(id, translation_id)
    ON DELETE RESTRICT;


-- 8. Create indexes for revision history and workflow lookups.

CREATE INDEX idx_hymn_revisions_translation_id
    ON hymn_translation_revisions(translation_id);

CREATE INDEX idx_hymn_revisions_language_id
    ON hymn_translation_revisions(language_id);

CREATE INDEX idx_hymn_revisions_status
    ON hymn_translation_revisions(status);

CREATE INDEX idx_hymn_revisions_created_by
    ON hymn_translation_revisions(created_by);

CREATE UNIQUE INDEX idx_hymn_revisions_current_per_translation
    ON hymn_translation_revisions(translation_id)
    WHERE is_current_submission = TRUE;

CREATE UNIQUE INDEX idx_hymn_revisions_published_per_translation
    ON hymn_translation_revisions(translation_id)
    WHERE is_published = TRUE;


-- 9. Replace the original duplicate index with revision-aware protection.
-- Active drafts, pending submissions, and published revisions are protected.
-- Rejected and superseded historical revisions do not block new submissions.

DROP INDEX idx_hymn_translations_language_hash;

CREATE UNIQUE INDEX idx_hymn_revisions_language_hash_active
    ON hymn_translation_revisions(language_id, lyrics_hash)
    WHERE is_current_submission = TRUE OR is_published = TRUE;
