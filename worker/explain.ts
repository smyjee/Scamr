import { maskMessage } from '../src/core/mask';
import { buildMessages, RESPONSE_SCHEMA } from './lib/prompt';
import { allowRequest, type RateLimitBinding } from './lib/ratelimit';
import { validateExplanation } from './lib/sanitize';
import { verifyTurnstile } from './lib/turnstile';
import { MAX_BODY_BYTES, validateExplainRequest } from './lib/validate';

// POST /api/explain: the only server code in Scamr, routed here by worker/index.ts.
// It never fetches, opens or follows anything in the message, never logs request
// bodies, and stores nothing.

interface AiBinding {
  run(model: string, input: Record<string, unknown>): Promise<unknown>;
}

export interface Env {
  AI?: AiBinding;
  AI_MODEL?: string;
  TURNSTILE_SECRET_KEY?: string;
  RATE_LIMITER?: RateLimitBinding;
}

export const DEFAULT_MODEL = '@cf/meta/llama-3.1-8b-instruct';

const HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
};

const json = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), { status, headers: HEADERS });
const fallback = (status: number, error: string) => json(status, { ok: false, fallback: true, error });

export const onRequestPost = async (context: { request: Request; env: Env }): Promise<Response> => {
  const { request, env } = context;
  try {
    if (!(request.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) return fallback(415, 'expected JSON');
    const declared = Number(request.headers.get('content-length') ?? '0');
    if (declared > MAX_BODY_BYTES) return fallback(413, 'body too large');

    const ip = request.headers.get('cf-connecting-ip');
    if (!(await allowRequest(ip ?? '', env.RATE_LIMITER))) return fallback(429, 'rate limited');

    const text = await request.text();
    if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) return fallback(413, 'body too large');
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      return fallback(400, 'invalid JSON');
    }
    const parsed = validateExplainRequest(raw);
    if (!parsed.ok) return fallback(400, parsed.error);
    const req = parsed.value;

    if (!env.TURNSTILE_SECRET_KEY || !(await verifyTurnstile(req.turnstileToken, env.TURNSTILE_SECRET_KEY, ip))) {
      return fallback(403, 'human check failed');
    }
    if (!env.AI) return fallback(503, 'AI not configured');

    // The person chose to remove numbers and emails: do it again here, in case the page didn't.
    const message = req.masked ? maskMessage(req.message) : req.message;
    const result = (await env.AI.run((env.AI_MODEL || DEFAULT_MODEL).trim(), {
      messages: buildMessages(message, req.findingIds, req.playbookId, req.verdict),
      response_format: { type: 'json_schema', json_schema: RESPONSE_SCHEMA },
      max_tokens: 600,
      temperature: 0.2,
    })) as { response?: unknown } | null;

    const explanation = validateExplanation(result?.response ?? null, req.verdict);
    if (!explanation) return fallback(502, 'unusable AI output');
    return json(200, { ok: true, ...explanation });
  } catch {
    // Deliberately no logging: request bodies contain the message.
    return fallback(500, 'unavailable');
  }
};

export const onRequest = async (): Promise<Response> =>
  new Response(JSON.stringify({ ok: false, error: 'method not allowed' }), { status: 405, headers: { ...HEADERS, allow: 'POST' } });
