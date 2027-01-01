import { isConfusable } from './confusables';

export type ScriptName =
  | 'Latin' | 'Cyrillic' | 'Greek' | 'Armenian' | 'Han' | 'Hiragana' | 'Katakana' | 'Hangul' | 'Bopomofo'
  | 'Arabic' | 'Hebrew' | 'Thai' | 'Devanagari' | 'Georgian' | 'Other';

const SCRIPT_TESTS: ReadonlyArray<readonly [ScriptName, RegExp]> = [
  ['Latin', /\p{Script=Latin}/u],
  ['Cyrillic', /\p{Script=Cyrillic}/u],
  ['Greek', /\p{Script=Greek}/u],
  ['Armenian', /\p{Script=Armenian}/u],
  ['Han', /\p{Script=Han}/u],
  ['Hiragana', /\p{Script=Hiragana}/u],
  ['Katakana', /\p{Script=Katakana}/u],
  ['Hangul', /\p{Script=Hangul}/u],
  ['Bopomofo', /\p{Script=Bopomofo}/u],
  ['Arabic', /\p{Script=Arabic}/u],
  ['Hebrew', /\p{Script=Hebrew}/u],
  ['Thai', /\p{Script=Thai}/u],
  ['Devanagari', /\p{Script=Devanagari}/u],
  ['Georgian', /\p{Script=Georgian}/u],
];

export function scriptOf(ch: string): ScriptName | null {
  if (!/\p{L}/u.test(ch)) return null; // digits, hyphens and marks are script-neutral
  for (const [name, re] of SCRIPT_TESTS) if (re.test(ch)) return name;
  return 'Other';
}

export function scriptsIn(label: string): Set<ScriptName> {
  const set = new Set<ScriptName>();
  for (const ch of label) {
    const s = scriptOf(ch);
    if (s) set.add(s);
  }
  return set;
}

// Mixes that are normal in real names (UTS #39 "highly restrictive" profile).
const ALLOWED_MIXES: ReadonlyArray<ReadonlySet<ScriptName>> = [
  new Set<ScriptName>(['Latin', 'Han', 'Hiragana', 'Katakana']),
  new Set<ScriptName>(['Latin', 'Han', 'Hangul']),
  new Set<ScriptName>(['Latin', 'Han', 'Bopomofo']),
];

/** True if a single label mixes scripts in a way real names don't. */
export function isMixedScript(label: string): boolean {
  const scripts = scriptsIn(label);
  if (scripts.size <= 1) return false;
  return !ALLOWED_MIXES.some((allowed) => [...scripts].every((s) => allowed.has(s)));
}

/**
 * Whole-script spoof: every letter is from one non-Latin script and every one of
 * them is a Latin look-alike (e.g. all-Cyrillic "аррӏе").
 */
export function isWholeScriptSpoof(label: string): boolean {
  const scripts = scriptsIn(label);
  if (scripts.size !== 1 || scripts.has('Latin')) return false;
  const letters = [...label].filter((ch) => /\p{L}/u.test(ch));
  return letters.length >= 2 && letters.every((ch) => isConfusable(ch));
}

export function hasNonAscii(s: string): boolean {
  return /[^\p{ASCII}]/u.test(s);
}
