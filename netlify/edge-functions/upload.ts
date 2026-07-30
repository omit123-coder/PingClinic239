import { getStore } from '@netlify/blobs';
import type { Context } from '@netlify/edge-functions';

// Edge Function (not a regular Function) so the request body streams straight
// into Blob storage instead of being buffered into a single Lambda-style
// invocation payload — needed for larger video clips. If this store/upload
// path turns out to be too constrained in practice (Netlify's own limits),
// swap in Cloudinary's signed client-upload flow as documented in the
// project's build plan.
const MAX_BYTES = 100 * 1024 * 1024; // 100MB
const ALLOWED_CONTENT_TYPES = new Set(['image/jpeg', 'image/png', 'video/mp4', 'video/quicktime']);

export default async (request: Request, context: Context) => {
  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const contentType = request.headers.get('content-type') || 'application/octet-stream';
  if (!ALLOWED_CONTENT_TYPES.has(contentType)) {
    return new Response(JSON.stringify({ error: 'Unsupported file type' }), { status: 415, headers: { 'content-type': 'application/json' } });
  }

  const contentLength = Number(request.headers.get('content-length') || '0');
  if (contentLength && contentLength > MAX_BYTES) {
    return new Response(JSON.stringify({ error: 'File too large (100MB max)' }), { status: 413, headers: { 'content-type': 'application/json' } });
  }

  const url = new URL(request.url);
  const filename = url.searchParams.get('filename') || 'upload';
  const kind = url.searchParams.get('kind') || 'Screenshot';
  const key = `${Date.now()}-${Math.random().toString(36).slice(2)}-${filename}`.replace(/[^a-zA-Z0-9._-]/g, '_');

  const store = getStore('uploads');
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength > MAX_BYTES) {
    return new Response(JSON.stringify({ error: 'File too large (100MB max)' }), { status: 413, headers: { 'content-type': 'application/json' } });
  }

  await store.set(key, bytes, { metadata: { kind, filename, contentType } });

  const siteUrl = Deno.env.get('SITE_URL') || url.origin;
  const fileUrl = `${siteUrl}/api/uploaded-file?key=${encodeURIComponent(key)}`;

  return new Response(JSON.stringify({ url: fileUrl, key }), { status: 200, headers: { 'content-type': 'application/json' } });
};

export const config = { path: '/api/upload' };
