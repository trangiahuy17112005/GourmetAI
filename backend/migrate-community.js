import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes('neon.tech') ? { rejectUnauthorized: false } : false
});

async function runMigration() {
  const client = await pool.connect();

  try {
    console.log('Running community migration: migrations/community_schema.sql');
    const migrationSQL = fs.readFileSync(
      path.join(__dirname, 'migrations', 'community_schema.sql'),
      'utf8'
    );
    await client.query(migrationSQL);
    console.log('Community migration completed successfully.');
  } catch (error) {
    console.error('Community migration failed:', error);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

runMigration();
