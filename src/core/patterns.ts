import type { Normalized } from './normalize';

/**
 * Cue phrases are written as small regex fragments over the folded text
 * (lowercase, ASCII look-alikes, single spaces). Two shorthands:
 *   " " (a space) matches one space or newline,
 *   "…"           matches a short gap of up to 40 characters inside one sentence.
 * Every compiled pattern is linear-time: only bounded quantifiers, never nested
 * (checked by tests/unit/redos.test.ts with the same lint Promptr uses).
 */
const BEFORE = '(?<![\\p{L}\\p{N}])';
const AFTER = '(?![\\p{L}\\p{N}])';
export const GAP = '[^.!?\\n]{0,40}';

export function compile(fragments: readonly string[]): RegExp {
  return new RegExp(`${BEFORE}(?:${fragments.map(expand).join('|')})${AFTER}`, 'gu');
}

/** Expand the " " and "…" shorthands outside character classes. */
function expand(fragment: string): string {
  let out = '';
  let inClass = false;
  for (let i = 0; i < fragment.length; i++) {
    const c = fragment[i]!;
    if (c === '\\') {
      out += c + (fragment[i + 1] ?? '');
      i++;
    } else if (inClass) {
      if (c === ']') inClass = false;
      out += c;
    } else if (c === '[') {
      inClass = true;
      out += c;
    } else if (c === ' ') out += '[ \\n]';
    else if (c === '…') out += GAP;
    else out += c;
  }
  return out;
}

export interface Hit {
  /** Range in the folded text. */
  start: number;
  end: number;
  text: string;
}

export const MAX_HITS = 20;

export function hits(text: string, re: RegExp, limit = MAX_HITS): Hit[] {
  const out: Hit[] = [];
  re.lastIndex = 0;
  for (let m = re.exec(text); m && out.length < limit; m = re.exec(text)) {
    if (m[0].length === 0) {
      re.lastIndex++;
      continue;
    }
    out.push({ start: m.index, end: m.index + m[0].length, text: m[0] });
  }
  return out;
}

// Words that turn a request into advice: "never share this code", "we will not ask for your PIN".
const NEGATION = compile([
  'never', 'not', "don'?t", 'dont', 'do not', "won'?t", 'will not', 'no one', 'no-one', 'nobody', 'neither', 'nor', "shouldn'?t", 'should not', 'cannot', "can'?t", 'without',
]);

/** Start of the sentence containing `index` in the folded text. */
export function sentenceStart(text: string, index: number): number {
  for (let i = index - 1; i >= 0 && i >= index - 400; i--) {
    const c = text[i];
    if (c === '.' || c === '!' || c === '?' || c === '\n') return i + 1;
  }
  return Math.max(0, index - 400);
}

/** True if a negation word appears in the same sentence shortly before the hit. */
export function isNegated(n: Normalized, hit: Hit, window = 48): boolean {
  const from = Math.max(sentenceStart(n.text, hit.start), hit.start - window);
  const before = n.text.slice(from, hit.start);
  return hits(before, NEGATION, 1).length > 0;
}

export const NEGATION_PATTERN = NEGATION;
