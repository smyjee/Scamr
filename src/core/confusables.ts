// Copied from Linkr. A compact, bundled subset of Unicode confusables (UTS #39) covering the
// look-alikes most used in phishing: Cyrillic, Greek, Armenian and Latin
// extended/IPA/fullwidth forms that resemble ASCII letters and digits.
const PAIRS: ReadonlyArray<readonly [string, string]> = [
  // Cyrillic
  ['а', 'a'], ['в', 'b'], ['с', 'c'], ['ԁ', 'd'], ['е', 'e'], ['ё', 'e'], ['һ', 'h'], ['і', 'i'], ['ї', 'i'],
  ['ј', 'j'], ['к', 'k'], ['ӏ', 'l'], ['Ӏ', 'l'], ['м', 'm'], ['н', 'h'], ['о', 'o'], ['р', 'p'], ['ԛ', 'q'],
  ['г', 'r'], ['ѕ', 's'], ['т', 't'], ['џ', 'u'], ['ս', 'u'], ['ѵ', 'v'], ['ԝ', 'w'], ['х', 'x'], ['у', 'y'],
  ['ү', 'y'], ['ʐ', 'z'], ['А', 'a'], ['В', 'b'], ['С', 'c'], ['Е', 'e'], ['Н', 'h'], ['І', 'i'], ['Ј', 'j'],
  ['К', 'k'], ['М', 'm'], ['О', 'o'], ['Р', 'p'], ['Ѕ', 's'], ['Т', 't'], ['Х', 'x'], ['У', 'y'], ['ɡ', 'g'],
  ['ԍ', 'g'], ['ո', 'n'], ['ռ', 'n'], ['ց', 'g'], ['п', 'n'], ['ь', 'b'], ['ъ', 'b'], ['ѡ', 'w'], ['ԉ', 'l'],
  // Greek
  ['α', 'a'], ['β', 'b'], ['ϲ', 'c'], ['ε', 'e'], ['η', 'n'], ['ι', 'i'], ['κ', 'k'], ['ν', 'v'], ['ο', 'o'],
  ['ρ', 'p'], ['τ', 't'], ['υ', 'u'], ['χ', 'x'], ['γ', 'y'], ['ω', 'w'], ['Α', 'a'], ['Β', 'b'], ['Ε', 'e'],
  ['Ζ', 'z'], ['Η', 'h'], ['Ι', 'i'], ['Κ', 'k'], ['Μ', 'm'], ['Ν', 'n'], ['Ο', 'o'], ['Ρ', 'p'], ['Τ', 't'],
  ['Υ', 'y'], ['Χ', 'x'], ['ϳ', 'j'], ['ɑ', 'a'],
  // Armenian
  ['օ', 'o'], ['ս', 'u'], ['հ', 'h'], ['ք', 'p'], ['զ', 'q'], ['ա', 'w'], ['ւ', 'l'], ['լ', 'l'], ['ճ', 'n'],
  ['Ս', 'u'], ['Օ', 'o'],
  // Latin extended / IPA / small caps / dotless
  ['ı', 'i'], ['ȷ', 'j'], ['ł', 'l'], ['ƚ', 'l'], ['ɩ', 'i'], ['ɪ', 'i'], ['ʟ', 'l'], ['ɴ', 'n'], ['ʀ', 'r'],
  ['ʏ', 'y'], ['ᴀ', 'a'], ['ʙ', 'b'], ['ᴄ', 'c'], ['ᴅ', 'd'], ['ᴇ', 'e'], ['ɢ', 'g'], ['ʜ', 'h'], ['ᴊ', 'j'],
  ['ᴋ', 'k'], ['ᴍ', 'm'], ['ᴏ', 'o'], ['ᴘ', 'p'], ['ꜱ', 's'], ['ᴛ', 't'], ['ᴜ', 'u'], ['ᴠ', 'v'], ['ᴡ', 'w'],
  ['ᴢ', 'z'], ['ƅ', 'b'], ['ɗ', 'd'], ['ƒ', 'f'], ['ɦ', 'h'], ['ɱ', 'm'], ['ɲ', 'n'], ['ɵ', 'o'], ['ø', 'o'],
  ['đ', 'd'], ['ħ', 'h'], ['ŧ', 't'], ['ß', 'b'], ['þ', 'p'], ['ð', 'd'], ['ŀ', 'l'],
];

const TABLE = new Map<string, string>(PAIRS);

/** The ASCII letter a look-alike character stands for, or undefined. */
export function confusableOf(ch: string): string | undefined {
  return TABLE.get(ch);
}

/** True if the character is a known look-alike of an ASCII letter/digit. */
export function isConfusable(ch: string): boolean {
  return TABLE.has(ch);
}

/**
 * The "skeleton" of a string: NFKC (folds fullwidth and compatibility forms),
 * lowercase, strip combining marks, then map known look-alikes to ASCII.
 * Two names with the same skeleton look the same to a person.
 */
export function skeleton(input: string): string {
  const folded = input.normalize('NFKC').toLowerCase();
  let out = '';
  for (const ch of folded.normalize('NFD')) {
    if (/\p{M}/u.test(ch)) continue;
    out += TABLE.get(ch) ?? ch;
  }
  return out.normalize('NFC');
}

/**
 * A looser ASCII skeleton for typosquats that humans misread:
 * 0→o, 1/i/|/!→l, rn→m, vv→w, and the regular skeleton first.
 */
export function looseSkeleton(input: string): string {
  return skeleton(input)
    .replace(/rn/g, 'm')
    .replace(/vv/g, 'w')
    .replace(/0/g, 'o')
    .replace(/[1i|!]/g, 'l')
    .replace(/5/g, 's')
    .replace(/3/g, 'e');
}
