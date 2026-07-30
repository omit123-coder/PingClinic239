import type { Handler } from '@netlify/functions';
import { getPool } from './_shared/db';
import { randomToken } from './_shared/auth';
import { sendFounderNotification } from './_shared/email';

const ALLOWED_TYPES = new Set(['diagnosis', 'coaching']);

export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method not allowed' };
  }

  let body: any;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid JSON' }) };
  }

  const type = ALLOWED_TYPES.has(body.type) ? body.type : 'diagnosis';
  if (!body.name || !body.email || !body.contact) {
    return { statusCode: 400, body: JSON.stringify({ error: 'name, email and contact are required' }) };
  }

  const accessToken = randomToken();
  const status = type === 'coaching' ? 'lead_new' : 'awaiting_payment';

  const result = await getPool().query(
    `insert into cases
      (type, status, access_token, name, email, contact, platform, game, isp, router, specs, connection, symptoms, file_urls, preferred_slot)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
     returning id`,
    [
      type, status, accessToken, body.name, body.email, body.contact,
      body.platform || null, body.game || null, body.isp || null, body.router || null, body.specs || null,
      body.connection || null, body.symptoms || [], body.fileUrls || [], body.preferredSlot || null
    ]
  );
  const id = result.rows[0].id;

  if (type === 'coaching') {
    await sendFounderNotification(
      'New coaching lead: ' + body.name,
      `<p>${escapeHtml(body.name)} (${escapeHtml(body.email)}, ${escapeHtml(body.contact)}) wants to book coaching.</p>
       <p>Preferred time: ${escapeHtml(body.preferredSlot || 'unspecified')}</p>
       <p>Follow up to confirm a rate and arrange payment manually.</p>`
    );
  }

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, accessToken })
  };
};

function escapeHtml(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as any)[c]);
}
