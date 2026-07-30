import { getStore } from '@netlify/blobs';
import type { Context } from '@netlify/edge-functions';

// Serves a previously uploaded screenshot/clip back out. Keys are random and
// timestamped (unguessable) but not otherwise access-controlled — treat as
// "unlisted", not private. Founder notification emails link to the gated
// /admin view rather than embedding these URLs directly.
export default async (request: Request, context: Context) => {
  const url = new URL(request.url);
  const key = url.searchParams.get('key');
  if (!key) return new Response('Missing key', { status: 400 });

  const store = getStore('uploads');
  const result = await store.getWithMetadata(key, { type: 'arrayBuffer' });
  if (!result) return new Response('Not found', { status: 404 });

  const contentType = (result.metadata && (result.metadata as any).contentType) || 'application/octet-stream';
  return new Response(result.data as ArrayBuffer, { status: 200, headers: { 'content-type': contentType, 'cache-control': 'private, max-age=31536000' } });
};

export const config = { path: '/api/uploaded-file' };
