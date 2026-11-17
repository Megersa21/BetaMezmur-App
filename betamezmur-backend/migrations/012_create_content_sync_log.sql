
-- BetaMezmur migration 012
-- Creates a reliable change log for offline-first content synchronization.

CREATE TABLE content_sync_changes (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    entity_type VARCHAR(30) NOT NULL,
    entity_id BIGINT NOT NULL,
    language_id BIGINT,

    operation VARCHAR(20) NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT content_sync_changes_entity_type_check
        CHECK (entity_type IN ('HYMN', 'CATEGORY')),

    CONSTRAINT content_sync_changes_operation_check
        CHECK (operation IN ('UPSERT', 'DELETE')),

    CONSTRAINT content_sync_changes_language_fk
        FOREIGN KEY (language_id)
        REFERENCES languages(id)
        ON DELETE SET NULL
);

-- Efficient lookup of changes for a particular content item.
CREATE INDEX idx_content_sync_changes_entity
    ON content_sync_changes(entity_type, entity_id);

-- Efficient filtering of language-specific changes.
CREATE INDEX idx_content_sync_changes_language
    ON content_sync_changes(language_id, id);

-- Prevent accidental modification of the synchronization history.
-- The log is append-only; new changes receive new IDs.
