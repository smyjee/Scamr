import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/core/analyze';
import { segments } from '../../src/core/highlight';
import { normalize, toSpan } from '../../src/core/normalize';

const cp = (...c: number[]) => String.fromCodePoint(...c);

/** True if `i` is not in the middle of a surrogate pair. */
const onBoundary = (s: string, i: number) => {
  const c = s.charCodeAt(i);
  return i === 0 || i === s.length || !(c >= 0xdc00 && c <= 0xdfff);
};

describe('normalisation keeps an exact map back to the original', () => {
  it('folds case, accents, fullwidth and look-alike letters', () => {
    expect(normalize('ＵＲＧＥＮＴ Café Pаypal').text).toBe('urgent cafe paypal');
  });
  it('drops zero-width characters but records where they were', () => {
    const zw = cp(0x200b);
    const n = normalize(`Pay${zw}Pal`);
    expect(n.text).toBe('paypal');
    expect(n.hidden).toEqual([3]);
  });
  it('collapses whitespace and keeps line breaks', () => {
    expect(normalize('a   b \n\n c').text).toBe('a b\nc');
  });
  it('maps ranges back over emoji, ZWJ sequences and combining marks', () => {
    const family = [cp(0x1f469), cp(0x1f469), cp(0x1f467)].join(cp(0x200d));
    const combining = `e${cp(0x301)}`; // e + combining acute
    const original = `${family} Urgent ${combining}xpires today 🇬🇧!`;
    const n = normalize(original);
    const i = n.text.indexOf('urgent');
    const span = toSpan(n, i, i + 'urgent'.length);
    expect(original.slice(span.start, span.end)).toBe('Urgent');
    const j = n.text.indexOf('expires');
    const s2 = toSpan(n, j, j + 'expires'.length);
    expect(original.slice(s2.start, s2.end)).toBe(`${combining}xpires`);
    for (let k = 0; k < n.text.length; k++) {
      expect(onBoundary(original, n.starts[k]!)).toBe(true);
      expect(onBoundary(original, n.ends[k]!)).toBe(true);
    }
  });
});

describe('highlight segments', () => {
  const msg = `😱 URGENT: pay the £1.99 fee today at royalmail-fee.top or your parcel is returned 📦`;
  const r = analyze(msg);
  const segs = segments(msg, r.findings);

  it('reassemble exactly into the original message', () => {
    expect(segs.map((s) => s.text).join('')).toBe(msg);
  });
  it('never split a surrogate pair', () => {
    for (const s of segs) {
      expect(onBoundary(msg, s.start)).toBe(true);
      expect(onBoundary(msg, s.end)).toBe(true);
    }
  });
  it('give the link priority over the words around it, with a label', () => {
    const link = segs.find((s) => s.text === 'royalmail-fee.top');
    expect(link?.category).toBe('link');
    expect(link?.labels.length).toBeGreaterThan(0);
  });
  it('highlight urgency words as a tactic', () => {
    const today = segs.find((s) => s.text === 'URGENT');
    expect(today?.category).toBe('tactic');
  });
  it('handle overlapping and out-of-range spans safely', () => {
    const s = segments('abc', [{ id: 'urgency', severity: 'low', category: 'tactic', weight: 15, title: '', detail: '', technical: '', spans: [{ start: 1, end: 99 }, { start: 0, end: 2 }] }]);
    expect(s.map((x) => x.text).join('')).toBe('abc');
  });
});
