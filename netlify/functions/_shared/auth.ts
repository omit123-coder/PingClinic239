import crypto from 'crypto';

const COOKIE_NAME = 'pc_admin';

export function randomToken(bytes = 24): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

function sessionValue(): string {
  const secret = process.env.ADMIN_PASSWORD || '';
  return crypto.createHash('sha256').update('pingclinic-admin:' + secret).digest('hex');
}

export function adminCookieHeader(): string {
  const value = sessionValue();
  return `${COOKIE_NAME}=${value}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${60 * 60 * 12}`;
}

export function clearAdminCookieHeader(): string {
  return `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}

export function isAdminRequest(headers: Record<string, string | undefined>): boolean {
  const cookieHeader = headers.cookie || headers.Cookie || '';
  const match = cookieHeader.split(';').map(c => c.trim()).find(c => c.startsWith(COOKIE_NAME + '='));
  if (!match) return false;
  const value = match.substring(COOKIE_NAME.length + 1);
  return value === sessionValue();
}
