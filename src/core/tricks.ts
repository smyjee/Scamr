import { BRANDS, type Brand } from './brands';
import { skeleton } from './confusables';
import type { Normalized } from './normalize';
import { tokens } from './normalize';
import { hasNonAscii, isMixedScript, isWholeScriptSpoof } from './scripts';
import type { Span } from './types';

// Text tricks that dodge spam filters: look-alike letters, invisible characters,
// symbol/number swaps ("P@yPal", "Amaz0n") and SHOUTING.

/** Scam words that are commonly disguised with symbols or look-alike letters. */
const DISGUISED_WORDS = [
  'account', 'verify', 'verification', 'password', 'bank', 'banking', 'refund', 'prize', 'winner', 'free', 'cash', 'bitcoin', 'crypto', 'parcel', 'delivery', 'payment', 'login',
  'urgent', 'suspended', 'locked', 'security', 'reward', 'bonus', 'claim', 'gift', 'card', 'money', 'loan', 'invoice', 'confirm', 'update', 'wallet', 'package', 'tax', 'fine', 'toll',
];

const BRAND_NAMES: ReadonlyArray<readonly [string, Brand]> = BRANDS.flatMap((b) =>
  [...b.keywords, ...(b.says ?? []).filter((s) => !s.includes(' '))].filter((k) => k.length >= 4 && /^[a-z]+$/.test(k)).map((k) => [k, b] as const),
);
const BRAND_INDEX = new Map(BRAND_NAMES.map(([k, b]) => [k, b]));
const WORDS = new Set(DISGUISED_WORDS);

const LEET_L: Readonly<Record<string, string>> = { '0': 'o', '1': 'l', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '9': 'g', '@': 'a', $: 's', '|': 'l', '!': 'i', '€': 'e', '£': 'l' };
const LEET_I: Readonly<Record<string, string>> = { ...LEET_L, '1': 'i', '|': 'i' };

function deleet(s: string, map: Readonly<Record<string, string>>): string {
  let out = '';
  for (const ch of s) out += map[ch] ?? ch;
  return out;
}

export interface TrickHit {
  span: Span;
  token: string;
  reads: string;
  brand?: Brand;
}

/** Trim surrounding punctuation (but keep symbols used as letters, like @ $ ! |). */
function core(value: string, start: number): { value: string; start: number } {
  let a = 0;
  let b = value.length;
  while (a < b && /[("'“‘«[{<*_~,.:;?]/u.test(value[a]!)) a++;
  while (b > a && /[)"'”’»\]}>*_~,.:;?]/u.test(value[b - 1]!)) b--;
  // A trailing "!" is punctuation unless the token is mostly symbols.
  while (b > a + 3 && value[b - 1] === '!') b--;
  return { value: value.slice(a, b), start: start + a };
}

/** Single letters separated by spaces or dots ("P.a.y.P.a.l"). Exported for the ReDoS test. */
export const SPACED_WORD = /(?<![\p{L}\p{N}])\p{L}(?:[ ._*-]\p{L}){3,11}(?![\p{L}\p{N}])/gu;

/** Words written with digits or symbols in place of letters ("P@yPal", "Amaz0n", "acc0unt"). */
export function findObfuscated(original: string): TrickHit[] {
  const out: TrickHit[] = [];
  for (const tok of tokens(original)) {
    if (out.length >= 10) break;
    const { value, start } = core(tok.value, tok.start);
    if (value.length < 4 || value.length > 24) continue;
    if (!/[a-z]/i.test(value) || !/[0-9@$|!€£]/.test(value)) continue;
    if (/@.{1,64}\./.test(value) || /^[$£€]\d/.test(value) || /\d[.,:]\d/.test(value)) continue; // emails, prices, times
    const lower = value.toLowerCase();
    const dotted = lower.replace(/[._*-]/g, '');
    for (const map of [LEET_L, LEET_I]) {
      const reads = deleet(dotted, map);
      if (reads === lower) continue;
      const brand = BRAND_INDEX.get(reads);
      if (brand || WORDS.has(reads)) {
        out.push({ span: { start, end: start + value.length }, token: value, reads, brand });
        break;
      }
    }
  }
  // Spaced or dotted brand names: "P.a.y.P.a.l", "A m a z o n".
  const spaced = SPACED_WORD;
  spaced.lastIndex = 0;
  for (let m = spaced.exec(original); m && out.length < 12; m = spaced.exec(original)) {
    const reads = m[0].toLowerCase().replace(/[ ._*-]/g, '');
    const brand = BRAND_INDEX.get(reads);
    if (brand || WORDS.has(reads)) out.push({ span: { start: m.index, end: m.index + m[0].length }, token: m[0], reads, brand });
  }
  return out;
}

/** Words that mix alphabets, or are written entirely in look-alike letters, to read as an English word or brand. */
export function findHomoglyphs(original: string): TrickHit[] {
  const out: TrickHit[] = [];
  for (const tok of tokens(original)) {
    if (out.length >= 10) break;
    const { value, start } = core(tok.value, tok.start);
    if (value.length < 3 || !hasNonAscii(value)) continue;
    const letters = value.replace(/[^\p{L}]/gu, '');
    if (letters.length < 3) continue;
    if (!isMixedScript(letters) && !isWholeScriptSpoof(letters)) continue;
    const reads = skeleton(letters);
    if (!/^[a-z]+$/.test(reads)) continue; // mixed scripts that don't read as English are left alone
    out.push({ span: { start, end: start + value.length }, token: value, reads, brand: BRAND_INDEX.get(reads) });
  }
  return out;
}

const LETTER = /\p{L}/u;

/** Invisible characters sitting inside words (emoji joiners between emoji are fine). */
export function findInvisible(n: Normalized): Span[] {
  const spans: Span[] = [];
  const text = n.original;
  for (const at of n.hidden) {
    const cp = text.codePointAt(at)!;
    const bidi = (cp >= 0x202a && cp <= 0x202e) || (cp >= 0x2066 && cp <= 0x2069);
    const prev = previousChar(text, at);
    const next = String.fromCodePoint(text.codePointAt(at + 1) ?? 32);
    if (!bidi && !(LETTER.test(prev) && LETTER.test(next)) && !(LETTER.test(prev) && n.hidden.includes(at + 1))) continue;
    // Widen to the surrounding word so the highlight is visible.
    let s = at;
    let e = at + 1;
    while (s > 0 && !/\s/u.test(text[s - 1]!) && at - s < 40) s--;
    while (e < text.length && !/\s/u.test(text[e]!) && e - at < 40) e++;
    const last = spans[spans.length - 1];
    if (last && last.end >= s) last.end = Math.max(last.end, e);
    else spans.push({ start: s, end: e });
  }
  return spans;
}

function previousChar(text: string, at: number): string {
  if (at === 0) return ' ';
  const code = text.charCodeAt(at - 1);
  if (code >= 0xdc00 && code <= 0xdfff && at >= 2) return text.slice(at - 2, at);
  return text[at - 1]!;
}

// Acronyms and names that are normally written in capitals.
const ALLOWED_CAPS = new Set(['USPS', 'HMRC', 'DVLA', 'IRS', 'UPS', 'DHL', 'DPD', 'HSBC', 'NATWEST', 'ATO', 'CRA', 'SBI', 'HDFC', 'ICICI', 'OTP', 'PIN', 'ATM', 'UPI', 'KYC', 'USA', 'UK', 'EU', 'NHS', 'FBI', 'ASAP', 'BMO', 'CIBC', 'RBC', 'NAB', 'ANZ', 'AGL', 'BT', 'EE', 'SMS', 'PAN', 'GST', 'TFN', 'SSN', 'URGENT']);

/** Lots of capital letters: at least 4 long all-caps words, or mostly capitals overall. */
export function findShouting(original: string): Span[] {
  const words: Span[] = [];
  let letters = 0;
  let upper = 0;
  for (const tok of tokens(original)) {
    const { value, start } = core(tok.value, tok.start);
    for (const ch of value) {
      if (/\p{Lu}/u.test(ch)) {
        upper++;
        letters++;
      } else if (/\p{Ll}/u.test(ch)) letters++;
    }
    const w = value.replace(/[^\p{L}]/gu, '');
    if (w.length >= 4 && w === w.toUpperCase() && /\p{Lu}/u.test(w) && !ALLOWED_CAPS.has(w)) words.push({ start, end: start + value.length });
  }
  if (words.length >= 4 || (letters >= 30 && upper / letters >= 0.6)) return words.slice(0, 20);
  return [];
}
