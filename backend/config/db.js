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
    console.error('Please check your DATABASE_URL in .env file');
})

const warnOnPotentialRawQuery = (text, params) => {
    if (typeof text !== 'string') return;

    const hasPlaceholders = /\$\d+/.test(text);
    const hasParams = Array.isArray(params) && params.length > 0;

    if (!hasPlaceholders && !hasParams) {
        console.warn('[SQL SAFETY] Non-parameterized query detected. Verify this query does not concatenate user input.');
        return;
    }

    if (!hasPlaceholders && hasParams) {
        console.warn('[SQL SAFETY] Query received params without placeholders. Check query construction for correctness.');
    }
};

export default {
    query : (text, params) => {
        warnOnPotentialRawQuery(text, params);
        return pool.query(text, params);
    },
    pool
}
