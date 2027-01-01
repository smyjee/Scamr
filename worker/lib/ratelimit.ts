// Per-IP rate limiting. Uses the Workers rate-limiting binding when configured;
// otherwise a best-effort in-memory limit per isolate, keyed on a SHA-256 hash
// of the IP (the raw IP is never stored).

export interface RateLimitBinding {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export const MEMORY_LIMIT = 10;
export const MEMORY_WINDOW_MS = 60_000;
const MAX_ENTRIES = 5_000;

const buckets = new Map<string, { count: number; reset: number }>();

export async function hashIp(ip: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`scamr:${ip}`));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function memoryAllow(key: string, now = Date.now(), limit = MEMORY_LIMIT, windowMs = MEMORY_WINDOW_MS): boolean {
  if (buckets.size > MAX_ENTRIES) {
    for (const [k, v] of buckets) if (v.reset <= now) buckets.delete(k);
    if (buckets.size > MAX_ENTRIES) buckets.clear();
  }
  const b = buckets.get(key);
  if (!b || b.reset <= now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  b.count++;
  return b.count <= limit;
}

export function resetMemoryLimiter(): void {
  buckets.clear();
}

export async function allowRequest(ip: string, binding?: RateLimitBinding): Promise<boolean> {
  const key = await hashIp(ip || 'unknown');
  if (binding && typeof binding.limit === 'function') {
    try {
      return (await binding.limit({ key })).success;
    } catch {
      /* fall back to memory */
    }
  }
  return memoryAllow(key);
}
