-- Allow a translation to receive a new revision
-- containing the same lyrics as its previous revision.
--
-- Duplicate protection between different translations
-- is handled transactionally by checkDuplicateLyrics()
-- using PostgreSQL advisory transaction locks.

DROP INDEX IF EXISTS idx_hymn_revisions_language_hash_active;

CREATE INDEX idx_hymn_revisions_language_hash_active
    ON hymn_translation_revisions(language_id, lyrics_hash)
    WHERE is_current_submission = TRUE
       OR is_published = TRUE;
