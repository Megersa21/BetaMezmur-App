import fs from 'node:fs/promises';
import path from 'node:path';
import { pool } from './src/config/database.js';

async function applyMigration019() {
  const filename = '019_mobile_user_contacts.sql';
  const migrationPath = path.resolve(
    process.cwd(),
    'migrations',
    filename,
  );

  const client = await pool.connect();

  try {
    const existing = await client.query(
      'SELECT filename FROM schema_migrations WHERE filename = $1',
      [filename],
    );

    if (existing.rowCount && existing.rowCount > 0) {
      console.log(`${filename} is already applied. No changes made.`);
      return;
    }

    const sql = await fs.readFile(migrationPath, 'utf8');

    console.log(`Applying ${filename}...`);

    await client.query('BEGIN');

    try {
      await client.query(sql);

      await client.query(
        'INSERT INTO schema_migrations (filename) VALUES ($1)',
        [filename],
      );

      await client.query('COMMIT');

      console.log('SUCCESS: Migration 019 applied and recorded.');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    console.error('Migration failed:', error);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

applyMigration019();
