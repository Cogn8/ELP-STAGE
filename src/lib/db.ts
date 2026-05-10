import pg from 'pg';

const { Pool } = pg;

const rawConnectionString = (process.env.DATABASE_URL && process.env.DATABASE_URL !== 'base') 
  ? process.env.DATABASE_URL 
  : 'postgresql://neondb_owner:npg_ahE9nCV1XBJm@ep-silent-mud-aohc0bgp-pooler.c-2.ap-southeast-1.aws.neon.tech/neondb?sslmode=require';

// Cleanup connection string if it was copied as a psql command
const connectionString = rawConnectionString.replace(/^psql\s+'?|'?$/g, '').trim();

const pool = new Pool({
  connectionString,
  ssl: {
    rejectUnauthorized: false
  }
});

export const query = (text: string, params?: any[]) => pool.query(text, params);

export default pool;
