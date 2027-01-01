import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const headers = readFileSync(new URL('../../public/_headers', import.meta.url), 'utf8');
const get = (name: string) => new RegExp(`^\\s*${name}: (.+)$`, 'm').exec(headers)?.[1] ?? '';

describe('public/_headers', () => {
  const csp = get('Content-Security-Policy');
  it('has a strict CSP', () => {
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain("connect-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("base-uri 'none'");
    expect(csp).not.toMatch(/unsafe-inline|unsafe-eval|\*/);
  });
  it('allows only Turnstile as a third party', () => {
    const origins = [...csp.matchAll(/https:\/\/[^\s;]+/g)].map((m) => m[0]);
    expect(new Set(origins)).toEqual(new Set(['https://challenges.cloudflare.com']));
    const values = headers.split('\n').filter((l) => !l.trimStart().startsWith('#')).join('\n');
    expect(values).not.toMatch(/analytics|insights|googletagmanager|beacon|plausible|sentry/i);
  });
  it('sets the other security headers', () => {
    expect(get('Referrer-Policy')).toBe('no-referrer');
    expect(get('Cross-Origin-Opener-Policy')).toBe('same-origin');
    expect(get('Strict-Transport-Security')).toContain('max-age=63072000');
    expect(get('X-Content-Type-Options')).toBe('nosniff');
    const pp = get('Permissions-Policy');
    for (const p of ['camera=()', 'microphone=()', 'geolocation=()', 'clipboard-read=(self)', 'clipboard-write=(self)']) expect(pp).toContain(p);
  });
});
