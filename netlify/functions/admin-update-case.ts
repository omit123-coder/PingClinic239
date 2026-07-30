import type { Handler } from '@netlify/functions';
import { getPool } from './_shared/db';
import { isAdminRequest } from './_shared/auth';
import { sendClientEmail } from './_shared/email';

export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method not allowed' };
  }
  if (!isAdminRequest((event.headers as any) || {})) {
    return { statusCode: 401, body: JSON.stringify({ error: 'Not authenticated' }) };
  }

  let body: any;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid JSON' }) };
  }
  if (!body.id) {
    return { statusCode: 400, body: JSON.stringify({ error: 'id is required' }) };
  }

  const confidence = {
    network: Number(body.confidence?.network) || 0,
    hardware: Number(body.confidence?.hardware) || 0,
    software: Number(body.confidence?.software) || 0
  };
  const status = body.markDelivered ? 'delivered' : 'in_review';

  const { rows } = await getPool().query(
    `update cases set primary_cause = $1, severity = $2, confidence = $3, findings = $4, status = $5, updated_at = now()
     where id = $6 returning *`,
    [body.primaryCause || null, body.severity || null, JSON.stringify(confidence), JSON.stringify(body.findings || []), status, body.id]
  );
  const caseRow = rows[0];
  if (!caseRow) {
    return { statusCode: 404, body: JSON.stringify({ error: 'Not found' }) };
  }

  if (status === 'delivered' && caseRow.email) {
    const siteUrl = process.env.SITE_URL || 'http://localhost:8888';
    const reportUrl = `${siteUrl}/report.html?case=${caseRow.id}&token=${caseRow.access_token}`;
    await sendClientEmail(
      caseRow.email,
      'Your PingClinic239 diagnosis is ready',
      `<p>Your written diagnosis is ready: <a href="${reportUrl}">${reportUrl}</a></p>`
    );
  }

  return { statusCode: 200, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ok: true }) };
};
