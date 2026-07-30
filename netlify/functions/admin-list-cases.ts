import type { Handler } from '@netlify/functions';
import { getPool } from './_shared/db';
import { isAdminRequest } from './_shared/auth';
import { serializeCase } from './get-case';

export const handler: Handler = async (event) => {
  if (!isAdminRequest((event.headers as any) || {})) {
    return { statusCode: 401, body: JSON.stringify({ error: 'Not authenticated' }) };
  }
  const { rows } = await getPool().query('select * from cases order by created_at desc limit 200');
  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(rows.map(serializeCase))
  };
};
