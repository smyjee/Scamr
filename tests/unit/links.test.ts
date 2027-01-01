import { describe, expect, it } from 'vitest';
import { extractLinks, realDestination, refang } from '../../src/core/links';

const first = (text: string) => extractLinks(text)[0];

describe('link extraction (never opened)', () => {
  it('finds scheme links and bare domains, with exact offsets', () => {
    const text = 'Pay at https://royalmail-redelivery.top/pay?id=8, or visit evri-fee.info/uk.';
    const links = extractLinks(text);
    expect(links.map((l) => l.raw)).toEqual(['https://royalmail-redelivery.top/pay?id=8', 'evri-fee.info/uk']);
    for (const l of links) expect(text.slice(l.start, l.end)).toBe(l.raw);
    expect(links[0]!.registrable).toBe('royalmail-redelivery.top');
  });
  it('ignores prices, times, emails and ordinary words with dots', () => {
    expect(extractLinks('It costs £1.45, see you at 10.30. Email jo@example.com. e.g. this.')).toEqual([]);
  });
  it('undoes defanged links', () => {
    expect(refang('hxxps://evil[.]top')).toBe('https://evil.top');
    expect(first('go to hxxps://evil[.]top/x')?.registrable).toBe('evil.top');
  });
  it('keeps balanced parentheses and trims trailing punctuation', () => {
    expect(first('(see https://en.wikipedia.org/wiki/Scam_(fraud)).')?.raw).toBe('https://en.wikipedia.org/wiki/Scam_(fraud)');
  });
  it('reads the real host after "@"', () => {
    const l = first('https://paypal.com@198.51.100.7/login')!;
    expect(l.userinfo).toBe('paypal.com');
    expect(l.isIp).toBe(true);
    expect(realDestination(l)).toBe('198.51.100.7');
  });
  it('treats user@host/path as a disguised link but user@host as an email', () => {
    expect(first('paypal.com@evil.top/login')?.host).toBe('evil.top');
    expect(first('paypal.com@evil.top')).toBeUndefined();
  });
  it('flags dangerous schemes without parsing them as websites', () => {
    const l = first('javascript:alert(1)')!;
    expect(l.dangerous).toBe(true);
    expect(realDestination(l)).toBe('javascript: link');
  });
  it('recognises shorteners, risky endings and official domains', () => {
    expect(first('bit.ly/abc')?.shortener).toBe(true);
    expect(first('account-help.top')?.riskyTld).toBe(true);
    expect(first('https://www.amazon.co.uk/orders')?.official?.name).toBe('Amazon');
    expect(first('https://www.amazon.co.uk/orders')?.brandHit).toBeNull();
  });
  it('spots brand look-alikes with Linkr\'s brand check', () => {
    expect(first('paypal-secure-login.com')?.brandHit?.signal).toBe('plus-words');
    expect(first('paypa1.com')?.brandHit?.signal).toBe('typosquat');
    expect(first('https://pаypal.com')?.brandHit?.signal).toBe('confusable');
  });
  it('caps the number of links', () => {
    expect(extractLinks(Array.from({ length: 50 }, (_, i) => `site${i}.com`).join(' '))).toHaveLength(20);
  });
});
