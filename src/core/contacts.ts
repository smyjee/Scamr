import type { Normalized } from './normalize';
import { hits, type Hit } from './patterns';

// Phone numbers, email addresses and crypto wallet addresses found in the
// message. Scamr never calls, emails or looks any of them up; it only reads them.

export type Region = 'UK' | 'US' | 'CA' | 'AU' | 'IN' | 'EU';

// Linear-time candidates (single bounded character classes); validated in code.
export const CONTACT_PATTERNS = {
  phone: /(?<![\p{L}\p{N}+£$€₹.,])(?:\+|00)?\(?\d[\d ().-]{5,18}\d(?![\p{N}])/gu,
  email: /(?<![a-z0-9._%+-])[a-z0-9._%+-]{1,64}@[a-z0-9.-]{1,253}\.[a-z]{2,24}(?![a-z0-9-])/gu,
  btcLegacy: /(?<![A-Za-z0-9])[13][a-km-zA-HJ-NP-Z1-9]{25,34}(?![A-Za-z0-9])/g,
  btcBech32: /(?<![A-Za-z0-9])bc1[ac-hj-np-z02-9]{25,87}(?![A-Za-z0-9])/gi,
  eth: /(?<![A-Za-z0-9])0x[a-fA-F0-9]{40}(?![A-Za-z0-9])/g,
  tron: /(?<![A-Za-z0-9])T[1-9A-HJ-NP-Za-km-z]{33}(?![A-Za-z0-9])/g,
  // Words just before a number that mean it is a code, reference or account, not a phone number.
  notPhoneContext: /(?<![\p{L}])(?:code|otp|pin|passcode|ref|reference|order|invoice|account|acct|a\/c|sort code|card|ending|ending in|tracking|parcel|id|number is|no\.?|iban|bsb|ifsc|routing|policy|case|ticket|flight|booking|amount|total|balance|£|\$|€|₹)[\s:#-]{0,3}$/u,
} as const;

export interface PhoneHit {
  hit: Hit;
  digits: string;
  international: boolean;
  countryCode: string | null;
  premium: string | null;
}

const ONE_DIGIT_CC = new Set(['1', '7']);
const TWO_DIGIT_CC = new Set([
  '20', '27', '30', '31', '32', '33', '34', '36', '39', '40', '41', '43', '44', '45', '46', '47', '48', '49', '51', '52', '53', '54', '55', '56', '57', '58',
  '60', '61', '62', '63', '64', '65', '66', '81', '82', '84', '86', '90', '91', '92', '93', '94', '95', '98',
]);
const EU_CC = new Set(['30', '31', '32', '33', '34', '36', '39', '40', '43', '45', '46', '48', '49', '351', '352', '353', '354', '356', '357', '358', '359', '370', '371', '372', '385', '386', '420', '421']);
const HOME_CC: Readonly<Record<Region, ReadonlySet<string>>> = {
  UK: new Set(['44']),
  US: new Set(['1']),
  CA: new Set(['1']),
  AU: new Set(['61']),
  IN: new Set(['91']),
  EU: EU_CC,
};
/** Without a region, numbers from any of Scamr's main regions count as local. */
const DEFAULT_HOME = new Set(['1', '44', '61', '91']);
// Caribbean and Pacific "+1" area codes used in one-ring / callback fraud.
const ONE_RING_NANP = new Set(['876', '809', '829', '849', '473', '649', '284', '664', '767', '268', '340', '441', '758', '784', '869', '345', '246']);
// International premium / satellite ranges.
const PREMIUM_INTL = ['881', '882', '883', '870', '979', '808'];

function countryCode(digits: string): string {
  if (ONE_DIGIT_CC.has(digits[0]!)) return digits[0]!;
  const two = digits.slice(0, 2);
  return TWO_DIGIT_CC.has(two) ? two : digits.slice(0, 3);
}

function premiumKind(digits: string, international: boolean, cc: string | null): string | null {
  const national = international && cc ? digits.slice(cc.length) : digits;
  if (cc && PREMIUM_INTL.includes(cc)) return 'an international premium-rate or satellite number';
  // UK: 09 premium, 0871-0873 service numbers, 070 "personal" numbers often used to hide the caller.
  if ((!international && national.startsWith('09')) || (cc === '44' && national.startsWith('9'))) return 'a UK premium-rate (09) number';
  if ((!international && /^087[123]/.test(national)) || (cc === '44' && /^87[123]/.test(national))) return 'a UK service number that costs extra (0871–0873)';
  if ((!international && national.startsWith('070')) || (cc === '44' && national.startsWith('70'))) return 'a UK "personal" 070 number, which can cost a lot and hides where the caller is';
  // North America: 900 / 976 premium, and Caribbean one-ring area codes.
  const nanp = cc === '1' ? national : !international && national.length === 11 && national.startsWith('1') ? national.slice(1) : !international && national.length === 10 ? national : '';
  if (nanp && /^(?:900|976)/.test(nanp)) return 'a North American 900/976 premium-rate number';
  if (nanp && (cc === '1' || national.startsWith('1')) && ONE_RING_NANP.has(nanp.slice(0, 3))) return 'a Caribbean "+1" number used in one-ring and callback scams (it looks like a US or Canadian number, but calls are charged internationally)';
  // Australia: 190x premium.
  if ((!international && /^190\d/.test(national)) || (cc === '61' && /^190/.test(national))) return 'an Australian 190 premium-rate number';
  return null;
}

export function findPhones(n: Normalized): PhoneHit[] {
  const out: PhoneHit[] = [];
  for (const hit of hits(n.text, CONTACT_PATTERNS.phone)) {
    const digits = hit.text.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) continue;
    const before = n.text.slice(Math.max(0, hit.start - 16), hit.start);
    if (CONTACT_PATTERNS.notPhoneContext.test(before)) continue;
    // Dates and times (12-05-2024, 10.30-11.45) are not phone numbers.
    if (/^\d{1,4}[./-]\d{1,2}[./-]\d{1,4}$/.test(hit.text.trim())) continue;
    const trimmed = hit.text.trim();
    const international = trimmed.startsWith('+') || (trimmed.startsWith('00') && !trimmed.startsWith('000'));
    const intlDigits = trimmed.startsWith('00') ? digits.slice(2) : digits;
    const cc = international ? countryCode(intlDigits) : null;
    out.push({ hit, digits: international ? intlDigits : digits, international, countryCode: cc, premium: premiumKind(international ? intlDigits : digits, international, cc) });
  }
  return out;
}

export function isForeignNumber(p: PhoneHit, region?: Region): boolean {
  if (!p.international || !p.countryCode) return false;
  const home = region ? HOME_CC[region] : DEFAULT_HOME;
  return !home.has(p.countryCode);
}

export const FREEMAIL: ReadonlySet<string> = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.uk', 'yahoo.ca', 'yahoo.com.au', 'yahoo.co.in', 'ymail.com', 'rocketmail.com', 'hotmail.com', 'hotmail.co.uk', 'outlook.com', 'live.com', 'live.co.uk', 'msn.com',
  'aol.com', 'icloud.com', 'me.com', 'mac.com', 'proton.me', 'protonmail.com', 'gmx.com', 'gmx.net', 'gmx.de', 'mail.com', 'yandex.com', 'yandex.ru', 'mail.ru', 'rediffmail.com', 'qq.com', '163.com', '126.com',
  'zohomail.com', 'tutanota.com', 'tuta.io', 'inbox.com', 'btinternet.com', 'sky.com', 'bigpond.com', 'optusnet.com.au',
]);

export interface EmailHit {
  hit: Hit;
  address: string;
  domain: string;
  freemail: boolean;
}

export function findEmails(n: Normalized): EmailHit[] {
  return hits(n.text, CONTACT_PATTERNS.email).map((hit) => {
    const domain = hit.text.slice(hit.text.lastIndexOf('@') + 1).replace(/\.$/, '');
    return { hit, address: hit.text, domain, freemail: FREEMAIL.has(domain) };
  });
}

export interface WalletHit {
  start: number;
  end: number;
  kind: string;
  value: string;
}

const mixed = (s: string) => /\d/.test(s) && /[a-z]/.test(s) && /[A-Z]/.test(s);

/** Crypto wallet addresses, matched on the original text (they are case-sensitive). */
export function findWallets(original: string): WalletHit[] {
  const out: WalletHit[] = [];
  const scan = (re: RegExp, kind: string, ok: (s: string) => boolean = () => true) => {
    re.lastIndex = 0;
    for (let m = re.exec(original); m && out.length < 10; m = re.exec(original)) {
      if (ok(m[0])) out.push({ start: m.index, end: m.index + m[0].length, kind, value: m[0] });
    }
  };
  scan(CONTACT_PATTERNS.btcBech32, 'Bitcoin (bech32)', (s) => /\d/.test(s.slice(3)));
  scan(CONTACT_PATTERNS.btcLegacy, 'Bitcoin', mixed);
  scan(CONTACT_PATTERNS.eth, 'Ethereum / ERC-20');
  scan(CONTACT_PATTERNS.tron, 'TRON / USDT-TRC20', mixed);
  return out;
}
