import { describe, expect, it } from 'vitest';
import { checkBrands, isOfficial } from '../../src/core/brandcheck';
import { BRANDS } from '../../src/core/brands';
import { domainInfo } from '../../src/core/domain';
import { extractLinks } from '../../src/core/links';

describe('brand list (adapted from Linkr)', () => {
  it('every official domain is judged official', () => {
    for (const b of BRANDS) {
      for (const d of b.domains.filter((x) => x.includes('.'))) {
        const info = domainInfo(d);
        expect(isOfficial(b, d, info.label, info.publicSuffix), `${b.name} ${d}`).toBe(true);
      }
    }
  });
  it('country domains are official for country brands', () => {
    expect(extractLinks('amazon.co.uk')[0]?.official?.name).toBe('Amazon');
    expect(extractLinks('paypal.de')[0]?.official?.name).toBe('PayPal');
  });
  it('no brand look-alike on ordinary words', () => {
    for (const word of ['pineapple', 'purchase', 'stream', 'discard', 'appetite', 'butter', 'cupboard', 'staple', 'bellow', 'hydrant']) {
      const d = domainInfo(`${word}.com`);
      const hit = checkBrands({ hostAscii: `${word}.com`, hostUnicode: `${word}.com`, registrable: `${word}.com`, registrableUnicode: `${word}.com`, label: d.label, suffix: d.publicSuffix, subdomainUnicode: '', rest: '/', restHasBait: false });
      expect(hit, word).toBeNull();
    }
  });
  it('has text phrases for the brands scams impersonate most', () => {
    for (const name of ['Royal Mail', 'USPS', 'HMRC', 'IRS', 'Canada Revenue Agency (CRA)', 'Australian Taxation Office (ATO)', 'State Bank of India', 'Australia Post', 'Canada Post', 'E-ZPass']) {
      const b = BRANDS.find((x) => x.name === name)!;
      expect((b.says?.length ?? 0) + (b.SAYS?.length ?? 0), name).toBeGreaterThan(0);
    }
  });
});
