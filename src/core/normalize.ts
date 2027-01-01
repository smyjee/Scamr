import { confusableOf } from './confusables';
import type { Span } from './types';

/**
 * The message folded for matching, with a map back to the original text.
 *
 * Walks the message one code point at a time and:
 *  - drops zero-width, bidi-control and other invisible characters (recording where they were),
 *  - folds combining marks into the previous character (é → e, and the span still covers the mark),
 *  - applies NFKD compatibility folding (fullwidth, ligatures), lowercases, maps look-alike
 *    letters from other alphabets to ASCII (Cyrillic а → a) and curly quotes/dashes to ASCII,
 *  - collapses runs of whitespace to one space (or one newline if the run had a line break).
 *
 * For every UTF-16 unit of `text`, `starts[i]`/`ends[i]` give the original range of the code
 * point(s) it came from. Ranges always sit on code-point boundaries, so a highlight never
 * splits an emoji or separates a letter from its accent.
 */
export interface Normalized {
  original: string;
  text: string;
  starts: number[];
  ends: number[];
  /** Original offsets of invisible characters that were dropped (excluding emoji joiners and variation selectors). */
  hidden: number[];
}

// Invisible formatting characters that have no place inside ordinary words
// (checked by code point: a regex class of them would itself contain joiners).
const INVISIBLE_RANGES: ReadonlyArray<readonly [number, number]> = [
  [0x00ad, 0x00ad], [0x034f, 0x034f], [0x061c, 0x061c], [0x115f, 0x1160], [0x17b4, 0x17b5], [0x180e, 0x180e], [0x200b, 0x200c],
  [0x200e, 0x200f], [0x202a, 0x202e], [0x2060, 0x2064], [0x2066, 0x206f], [0x3164, 0x3164], [0xfeff, 0xfeff],
];
const isInvisible = (cp: number) => INVISIBLE_RANGES.some(([lo, hi]) => cp >= lo && cp <= hi);
// Emoji plumbing: zero-width joiner and variation selectors. Dropped from the folded text too.
const isEmojiJoiner = (cp: number) => cp === 0x200d || (cp >= 0xfe00 && cp <= 0xfe0f);
const MARK = /^\p{M}$/u;
const SPACE = /^\s$/u;
const NEWLINE = /^[\n\r\u2028\u2029\u0085]$/u;

const PUNCT_FOLD: Readonly<Record<string, string>> = {
  '\u2018': "'", '\u2019': "'", '\u201b': "'", '\u02bc': "'", '`': "'", '\u00b4': "'",
  '\u201c': '"', '\u201d': '"', '\u201e': '"', '\u00ab': '"', '\u00bb': '"',
  '\u2010': '-', '\u2011': '-', '\u2012': '-', '\u2013': '-', '\u2014': '-', '\u2212': '-',
};

export function normalize(original: string): Normalized {
  let text = '';
  const starts: number[] = [];
  const ends: number[] = [];
  const hidden: number[] = [];
  let offset = 0;
  let lastFrom = -1; // index in `text` where the last visible source character's output begins

  const push = (s: string, start: number, end: number) => {
    lastFrom = text.length;
    for (let k = 0; k < s.length; k++) {
      starts.push(start);
      ends.push(end);
    }
    text += s;
  };

  for (const ch of original) {
    const start = offset;
    offset += ch.length;
    const cp = ch.codePointAt(0)!;
    if (isEmojiJoiner(cp)) {
      if (ch === '\u200d' && lastFrom >= 0) for (let k = lastFrom; k < text.length; k++) ends[k] = offset;
      // A joiner between two letters is still suspicious (emoji joiners sit between emoji).
      if (ch === '\u200d') hidden.push(start);
      continue;
    }
    if (isInvisible(cp)) {
      hidden.push(start);
      continue;
    }
    if (MARK.test(ch)) {
      if (lastFrom >= 0) for (let k = lastFrom; k < text.length; k++) ends[k] = offset;
      continue;
    }
    if (SPACE.test(ch)) {
      const nl = NEWLINE.test(ch);
      const last = text[text.length - 1];
      if (last === ' ' || last === '\n') {
        if (nl && last === ' ') text = `${text.slice(0, -1)}\n`;
        ends[ends.length - 1] = offset;
        continue;
      }
      push(nl ? '\n' : ' ', start, offset);
      continue;
    }
    const folded = PUNCT_FOLD[ch] ?? foldChar(ch);
    if (folded) push(folded, start, offset);
  }
  return { original, text, starts, ends, hidden };
}

function foldChar(ch: string): string {
  let out = '';
  for (const c of ch.normalize('NFKD')) {
    if (MARK.test(c)) continue;
    const lower = c.toLowerCase();
    for (const l of lower) out += confusableOf(l) ?? l;
  }
  return out;
}

/** Map a [start, end) range of the folded text back to the original message. */
export function toSpan(n: Normalized, start: number, end: number): Span {
  if (end <= start || start >= n.starts.length) return { start: 0, end: 0 };
  return { start: n.starts[start]!, end: n.ends[Math.min(end, n.ends.length) - 1]! };
}

/** Split the original text into whitespace-separated tokens with their offsets (linear scan, no regex). */
export function tokens(text: string): Array<{ start: number; end: number; value: string }> {
  const out: Array<{ start: number; end: number; value: string }> = [];
  let i = 0;
  const n = text.length;
  while (i < n) {
    while (i < n && isSpace(text.charCodeAt(i))) i++;
    const start = i;
    while (i < n && !isSpace(text.charCodeAt(i))) i++;
    if (i > start) out.push({ start, end: i, value: text.slice(start, i) });
  }
  return out;
}

function isSpace(c: number): boolean {
  return c === 32 || (c >= 9 && c <= 13) || c === 0xa0 || c === 0x2028 || c === 0x2029 || c === 0x3000 || (c >= 0x2000 && c <= 0x200a) || c === 0x1680 || c === 0x202f || c === 0x205f || c === 0x85;
}
