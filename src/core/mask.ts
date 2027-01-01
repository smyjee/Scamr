// Removes personal numbers and email addresses from a message before it is sent
// for the optional AI explanation. Used by the browser (on by default, shown in
// the confirmation panel) and again by the server as a second layer.
// Links are kept: the AI needs them to explain the scam, and nothing opens them.

// Email addresses (bounded parts, no nesting).
const EMAIL = /[\p{L}\p{N}._%+-]{1,64}@[\p{L}\p{N}.-]{1,253}\.\p{L}{2,24}/gu;
// IBANs: two letters, two check digits, then 10–30 letters or digits, optionally grouped by spaces.
const IBAN = /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]){10,30}\b/g;
// Runs of digits, possibly split by spaces, dashes, dots or brackets; masked when they hold 4 or more digits:
// phone numbers, card and account numbers, sort codes, one-time codes.
// A run straight after a currency sign or a decimal point is an amount, and is kept.
const DIGITS = /(?<![\p{Sc}\p{N}.,])\(?\+?\d[\d ().-]{0,60}\d/gu;

export const MASKS = { EMAIL, IBAN, DIGITS } as const;

export const MASK_EMAIL = '[email removed]';
export const MASK_NUMBER = '[number removed]';

const digitCount = (s: string) => s.replace(/\D/g, '').length;

export function maskMessage(text: string): string {
  return text
    .replace(EMAIL, MASK_EMAIL)
    .replace(IBAN, MASK_NUMBER)
    .replace(DIGITS, (m) => (digitCount(m) >= 4 ? MASK_NUMBER : m));
}
