import type { Handler } from '@netlify/functions';
import { getPool } from './_shared/db';
import { paypalFetch } from './_shared/paypal';

const DIAGNOSIS_FEE_CENTS = 5500; // $55 flat consulting fee

export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method not allowed' };
  }
  if (!process.env.PAYPAL_CLIENT_ID || !process.env.PAYPAL_CLIENT_SECRET) {
    return { statusCode: 500, body: JSON.stringify({ error: 'PayPal is not configured' }) };
  }

  let body: any;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid JSON' }) };
  }
  if (!body.caseId) {
    return { statusCode: 400, body: JSON.stringify({ error: 'caseId is required' }) };
  }

  const { rows } = await getPool().query('select id from cases where id = $1 and type = $2', [body.caseId, 'diagnosis']);
  if (!rows.length) {
    return { statusCode: 404, body: JSON.stringify({ error: 'Case not found' }) };
  }
  const caseRow = rows[0];
  const siteUrl = process.env.SITE_URL || 'http://localhost:8888';

  const order = await paypalFetch('/v2/checkout/orders', {
    method: 'POST',
    body: {
      intent: 'CAPTURE',
      purchase_units: [{
        reference_id: caseRow.id,
        custom_id: caseRow.id,
        description: 'PingClinic239 — Flat Diagnosis Consult',
        amount: { currency_code: 'USD', value: (DIAGNOSIS_FEE_CENTS / 100).toFixed(2) }
      }],
      application_context: {
        brand_name: 'PingClinic239',
        user_action: 'PAY_NOW',
        return_url: `${siteUrl}/api/paypal-capture?caseId=${caseRow.id}`,
        cancel_url: `${siteUrl}/diagnose.html#booking`
      }
    }
  });

  const approveLink = (order.links || []).find((l: any) => l.rel === 'approve');
  if (!approveLink) {
    return { statusCode: 500, body: JSON.stringify({ error: 'No approval link returned by PayPal' }) };
  }

  await getPool().query('update cases set payment_order_id = $1, updated_at = now() where id = $2', [order.id, caseRow.id]);

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: approveLink.href })
  };
};
