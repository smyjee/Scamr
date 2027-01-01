import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { readHandoff } from '../../src/core/handoff';
import { MAX_INPUT } from '../../src/core/limits';
import { guessRegion } from '../../src/core/region';

const loc = (href: string) => {
  const u = new URL(href, 'https://scamr.example');
  return { hash: u.hash, search: u.search, pathname: u.pathname };
};

describe('#text= hand-off', () => {
  it('reads and decodes the fragment', () => {
    const msg = 'Royal Mail: pay £1.45 at royalmail-redelivery.top & soon 😀';
    expect(readHandoff(loc(`/#text=${encodeURIComponent(msg)}`))).toEqual({ text: msg, truncated: false });
  });
  it('ignores other fragments and plain pages', () => {
    expect(readHandoff(loc('/#privacy'))).toBeNull();
    expect(readHandoff(loc('/'))).toBeNull();
    expect(readHandoff(loc('/?text=hello'))).toBeNull();
  });
  it('cuts text longer than the limit and says so', () => {
    const r = readHandoff(loc(`/#text=${'a'.repeat(MAX_INPUT + 5)}`))!;
    expect(r.text.length).toBe(MAX_INPUT);
    expect(r.truncated).toBe(true);
  });
  it('reads the share-target query on /share, without repeating the link', () => {
    const r = readHandoff(loc(`/share?title=Alert&text=${encodeURIComponent('Pay now at evil.top/x')}&url=${encodeURIComponent('evil.top/x')}`));
    expect(r!.text).toBe('Alert\nPay now at evil.top/x');
  });
});

describe('share-target service worker (public/share-sw.js)', () => {
  const src = readFileSync(new URL('../../public/share-sw.js', import.meta.url), 'utf8');
  const listeners: Record<string, (e: unknown) => void> = {};
  const sandbox: Record<string, unknown> = {
    URL,
    self: { addEventListener: (t: string, fn: (e: unknown) => void) => (listeners[t] = fn), location: { origin: 'https://scamr.example' } },
    Response: { redirect: (url: string, status: number) => ({ url, status }) },
  };
  runInNewContext(src, sandbox);
  const shareRedirect = sandbox.shareRedirect as (href: string) => string;

  it('maps /share to a fragment, so the text never reaches the server', () => {
    const href = shareRedirect('https://scamr.example/share?text=Hi%20Mum%20new%20number&url=');
    expect(href).toBe(`https://scamr.example/#text=${encodeURIComponent('Hi Mum new number')}`);
    expect(new URL(href).search).toBe('');
  });
  it('the fragment it builds is read back by the app', () => {
    const href = shareRedirect('https://scamr.example/share?title=T&text=Body');
    expect(readHandoff(loc(href))!.text).toBe('T\nBody');
  });
  it('answers only same-origin /share navigations and makes no requests', () => {
    let responded: unknown = null;
    const ev = (url: string, mode = 'navigate') => ({ request: { url, mode }, respondWith: (r: unknown) => (responded = r) });
    listeners.fetch!(ev('https://scamr.example/assets/app.js', 'no-cors'));
    listeners.fetch!(ev('https://scamr.example/'));
    listeners.fetch!(ev('https://other.example/share?text=x'));
    expect(responded).toBeNull();
    listeners.fetch!(ev('https://scamr.example/share?text=x'));
    expect(responded).toEqual({ url: 'https://scamr.example/#text=x', status: 303 });
    expect(src).not.toMatch(/\bfetch\s*\(|\bcaches\.|importScripts/);
  });
});

describe('region guess', () => {
  it.each([
    [['en-GB'], 'UK'], [['en-US'], 'US'], [['fr-CA'], 'CA'], [['en-AU'], 'AU'], [['en-NZ'], 'AU'],
    [['en-IN'], 'IN'], [['hi'], 'IN'], [['de-DE'], 'EU'], [['en'], 'EU'], [[], 'EU'],
  ])('%j → %s', (langs, region) => expect(guessRegion(langs)).toBe(region));
});
