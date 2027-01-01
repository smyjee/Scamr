import { onRequest, onRequestPost, type Env } from './explain';

/**
 * Worker entry. wrangler.jsonc routes only /api/* here (assets.run_worker_first);
 * every other path is served by the static asset server, with public/_headers.
 */
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/explain') {
      return request.method === 'POST' ? onRequestPost({ request, env }) : onRequest();
    }
    return new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } });
  },
};
