import type { Handler } from '@netlify/functions';
import { getPool } from './_shared/db';
import { paypalFetch } from './_shared/paypal';
import { sendFounderNotification, sendClientEmail } from './_shared/email';

// PayPal redirects the browser here after the buyer approves the order
// (return_url set in create-checkout-session.ts). PayPal appends `token`
// (the order id) and `PayerID` as query params; we appended `caseId` ourselves.
export const handler: Handler = async (event) => {
  const siteUrl = process.env.SITE_URL || 'http://localhost:8888';
  const caseId = event.queryStringParameters?.caseId;
  const orderId = event.queryStringParameters?.token;

  if (!caseId || !orderId) {
    return { statusCode: 302, headers: { Location: `${siteUrl}/diagnose.html#booking` } };
  }

  try {
    const capture = await paypalFetch(`/v2/checkout/orders/${orderId}/capture`, { method: 'POST' });
    const captureInfo = capture.purchase_units?.[0]?.payments?.captures?.[0];
    const amountCents = captureInfo ? Math.round(parseFloat(captureInfo.amount.value) * 100) : null;

    const { rows } = await getPool().query(
      `update cases set status = 'paid', payment_order_id = $1, payment_capture_id = $2, amount = $3, updated_at = now()
       where id = $4 returning *`,
      [orderId, captureInfo?.id || null, amountCents, caseId]
    );
    const caseRow = rows[0];

    if (caseRow) {
      const reportUrl = `${siteUrl}/report.html?case=${caseRow.id}&token=${caseRow.access_token}`;
      await sendFounderNotification(
        `Paid diagnosis: ${caseRow.name} (${caseRow.game || 'unspecified game'})`,
        `<p><strong>${escapeHtml(caseRow.name)}</strong> (${escapeHtml(caseRow.email)}) paid $${((amountCents || 0) / 100).toFixed(2)} via PayPal.</p>
         <p>Contact: ${escapeHtml(caseRow.contact)} &middot; Preferred time: ${escapeHtml(caseRow.preferred_slot || 'unspecified')}</p>
         <p>Platform: ${escapeHtml(caseRow.platform || '—')} &middot; Game: ${escapeHtml(caseRow.game || '—')} &middot; ISP: ${escapeHtml(caseRow.isp || '—')}</p>
         <p>Symptoms: ${escapeHtml((caseRow.symptoms || []).join(', ') || '—')}</p>
         <p>Files: ${(caseRow.file_urls || []).map((u: string) => `<a href="${u}">${u}</a>`).join('<br>') || 'none'}</p>
         <p><a href="${siteUrl}/admin/case.html?id=${caseRow.id}">Open in admin</a></p>`
      );
      await sendClientEmail(
        caseRow.email,
        'Your PingClinic239 diagnosis is booked',
        `<p>Thanks ${escapeHtml(caseRow.name)} — payment received. We'll reach out at ${escapeHtml(caseRow.contact)} around your chosen time.</p>
         <p>Your case link (bookmark it): <a href="${reportUrl}">${reportUrl}</a></p>`
      );
    }

    return { statusCode: 302, headers: { Location: `${siteUrl}/thank-you.html?case=${caseId}` } };
  } catch (err) {
    console.error('PayPal capture failed', err);
    return { statusCode: 302, headers: { Location: `${siteUrl}/diagnose.html#booking` } };
  }
};

function escapeHtml(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as any)[c]);
}
