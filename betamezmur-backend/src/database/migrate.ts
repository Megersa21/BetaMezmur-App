import fs from 'node:fs/promises';
import path from 'node:path';
import { pool } from '../config/database.js';

const migrationsDirectory = path.resolve(process.cwd(), 'migrations');

async function runMigrations(): Promise<void> {
  let client;

  try {
    client = await pool.connect();

    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        filename VARCHAR(255) NOT NULL UNIQUE,
        executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const files = (await fs.readdir(migrationsDirectory))
      .filter((file) => /^\d+_[a-z0-9_-]+\.sql$/i.test(file))
      .sort();

    if (files.length === 0) {
      console.log('No migration files found.');
      return;
    }

    for (const filename of files) {
      const existing = await client.query(
        'SELECT id FROM schema_migrations WHERE filename = $1',
        [filename],
      );

      if (existing.rowCount && existing.rowCount > 0) {
        console.log(`Already applied: ${filename}`);
        continue;
      }

      const migrationPath = path.join(migrationsDirectory, filename);

      const sql = await fs.readFile(migrationPath, 'utf8');

      console.log(`Applying migration: ${filename}`);

      await client.query('BEGIN');

      try {
        await client.query(sql);

        await client.query(
          'INSERT INTO schema_migrations (filename) VALUES ($1)',
          [filename],
        );

        await client.query('COMMIT');

        console.log(`Successfully applied: ${filename}`);
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }

    console.log('All database migrations completed.');
  } finally {
    client?.release();
    await pool.end();
  }
}

runMigrations().catch((error: unknown) => {
  console.error('Database migration failed:', error);
  process.exitCode = 1;
});
