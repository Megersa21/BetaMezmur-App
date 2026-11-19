import fs from 'node:fs/promises';
import path from 'node:path';
import { testPool } from '../config/testDatabase.js';

const migrationsDirectory = path.resolve(process.cwd(), 'migrations');

async function runTestMigrations(): Promise<void> {
  let client;

  try {
    client = await testPool.connect();

    // Safety check: ensure we are exclusively connected to the test database.
    const dbCheck = await client.query<{ current_database: string }>(
      'SELECT current_database()',
    );
    const dbName = dbCheck.rows[0]?.current_database;
    if (!dbName || !dbName.includes('test')) {
      throw new Error(
        `Safety abort: Connected to "${dbName}", which does not appear to be the test database.`,
      );
    }
    console.log(`Connected to test database: ${dbName}`);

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
        console.log(`Already applied to test DB: ${filename}`);
        continue;
      }

      const migrationPath = path.join(migrationsDirectory, filename);
      const sql = await fs.readFile(migrationPath, 'utf8');

      console.log(`Applying migration to test DB: ${filename}`);

      await client.query('BEGIN');

      try {
        await client.query(sql);

        await client.query(
          'INSERT INTO schema_migrations (filename) VALUES ($1)',
          [filename],
        );

        await client.query('COMMIT');

        console.log(`Successfully applied to test DB: ${filename}`);
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }

    console.log('All test database migrations completed successfully.');
  } finally {
    client?.release();
    await testPool.end();
  }
}

runTestMigrations().catch((error: unknown) => {
  console.error('Test database migration failed:', error);
  process.exitCode = 1;
});
