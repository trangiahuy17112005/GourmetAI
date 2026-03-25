import dotenv from 'dotenv';
import pkg from 'pg';

dotenv.config();

const { Pool } = pkg;

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false,
})

pool.on('connect', () => {
    console.log('Database connected successfully');
})

pool.on('error', (err) => {
    console.error('Database connection error:', err);
    process.exit(-1);
})

export default {
    query : (text, params) => pool.query(text, params),
    pool
}
