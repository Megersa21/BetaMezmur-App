import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const databaseUrl = process.env.DATABASE_URL?.trim();
const isProduction = process.env.NODE_ENV === 'production';

// Use DATABASE_URL for hosted PostgreSQL providers such as Neon.
// Retain individual DB_* variables for local development.
const pool = new Pool({
  ...(databaseUrl
    ? {
        connectionString: databaseUrl,
      }
    : {
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT) || 5432,
        database: process.env.DB_NAME || 'betamezmur_db',
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD,
      }),

  // Require certificate-verified TLS for hosted and production connections.
  ssl:
    databaseUrl || isProduction
      ? {
          rejectUnauthorized: true,
        }
      : undefined,

  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (error) => {
  console.error('Unexpected PostgreSQL error:', error.message);
});

export { pool };
