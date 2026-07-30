import { getDatabase } from '@netlify/database';
import type { Pool } from 'pg';

let pool: Pool | undefined;

// Schema lives in netlify/database/migrations/ now (applied via
// `netlify database migrations apply` locally, or automatically on deploy) —
// no more ad-hoc runtime CREATE TABLE.
export function getPool(): Pool {
  if (!pool) {
    pool = getDatabase().pool as unknown as Pool;
  }
  return pool;
}
