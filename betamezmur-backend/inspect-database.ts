import { pool } from './src/config/database.js';

async function inspectDatabase() {
  try {
    const migrations = await pool.query(
      'SELECT filename FROM schema_migrations ORDER BY filename'
    );

    console.log('\nAPPLIED MIGRATIONS:');
    console.table(migrations.rows);

    const columns = await pool.query(`
      SELECT column_name, is_nullable, data_type
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'users'
      ORDER BY ordinal_position
    `);

    console.log('\nACTUAL USERS TABLE COLUMNS:');
    console.table(columns.rows);
  } catch (error) {
    console.error('Inspection failed:', error);
  } finally {
    await pool.end();
  }
}

inspectDatabase();
