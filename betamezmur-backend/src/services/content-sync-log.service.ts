import type { PoolClient } from 'pg';

export type SyncEntityType = 'HYMN' | 'CATEGORY';
export type SyncOperation = 'UPSERT' | 'DELETE';

/**
 * Records a content change inside the same transaction as the
 * underlying content modification.
 *
 * The transaction-level advisory lock serializes log writers.
 * It is released automatically on COMMIT or ROLLBACK.
 */
export async function recordContentSyncChange(
  client: PoolClient,
  input: {
    entityType: SyncEntityType;
    entityId: string;
    operation: SyncOperation;
    languageId?: string | null;
  },
): Promise<void> {
  if (!/^[1-9]\d*$/.test(input.entityId)) {
    throw new Error('A valid synchronization entity ID is required.');
  }

  if (
    input.languageId !== undefined &&
    input.languageId !== null &&
    !/^[1-9]\d*$/.test(input.languageId)
  ) {
    throw new Error('A valid synchronization language ID is required.');
  }

  // All synchronization writers must acquire this same lock.
  await client.query('SELECT pg_advisory_xact_lock($1, $2)', [72419, 1]);

  await client.query(
    `
      INSERT INTO content_sync_changes (
        entity_type,
        entity_id,
        language_id,
        operation
      )
      VALUES ($1, $2, $3, $4);
    `,
    [
      input.entityType,
      input.entityId,
      input.languageId ?? null,
      input.operation,
    ],
  );
}
