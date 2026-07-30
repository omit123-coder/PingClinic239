import type { Handler } from '@netlify/functions';
import { getPool } from './_shared/db';
import { isAdminRequest } from './_shared/auth';

export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'GET') {
    return { statusCode: 405, body: 'Method not allowed' };
  }
  const id = event.queryStringParameters?.id;
  const token = event.queryStringParameters?.token;
  if (!id) {
    return { statusCode: 400, body: JSON.stringify({ error: 'id is required' }) };
  }

  const { rows } = await getPool().query('select * from cases where id = $1', [id]);
  if (!rows.length) {
    return { statusCode: 404, body: JSON.stringify({ error: 'Not found' }) };
  }
  const caseRow = rows[0];

  const admin = isAdminRequest((event.headers as any) || {});
  if (!admin && caseRow.access_token !== token) {
    return { statusCode: 403, body: JSON.stringify({ error: 'Invalid token' }) };
  }

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(serializeCase(caseRow))
  };
};

export function serializeCase(row: any) {
  return {
    id: row.id,
    type: row.type,
    status: row.status,
    name: row.name,
    email: row.email,
    contact: row.contact,
    platform: row.platform,
    game: row.game,
    isp: row.isp,
    router: row.router,
    specs: row.specs,
    connection: row.connection,
    symptoms: row.symptoms || [],
    fileUrls: row.file_urls || [],
    preferredSlot: row.preferred_slot,
    primaryCause: row.primary_cause,
    severity: row.severity,
    confidence: row.confidence,
    findings: row.findings,
    amount: row.amount,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}
