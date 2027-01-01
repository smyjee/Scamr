import { BRANDS, officialLabels, type Brand } from './brands';
import { looseSkeleton, skeleton } from './confusables';
import { hostIsOrUnder } from './domain';
import { hasNonAscii } from './scripts';

export type BrandSignal =
  | 'official'
  | 'confusable'
  | 'typosquat'
  | 'other-tld'
  | 'plus-words'
  | 'in-subdomain'
  | 'in-path';

export interface BrandHit {
  brand: Brand;
  signal: BrandSignal;
  /** The part of the address that triggered it. */
  evidence: string;
}

// Words that, glued to a brand name, make a typical scam domain ("paypal-secure").
const FILLER = new Set(
  ('secure security login log signin sign verify verification account accounts support help helpdesk service ' +
    'services online update updates my app team center centre billing pay payment payments id auth customer care info ' +
    'official web mail home portal alert alerts notice refund refunds delivery deliver parcel parcels track tracking ' +
    'wallet bank banking card gift reward rewards claim unlock confirm check status us uk usa store shop prime cloud ' +
    'connect access members member client user net live now get go protect safe fix recovery recover restore reset desk ' +
    'ticket contact mobile intl global hq inc ltd tax gov bonus prize redelivery post express fee fees review ' +
    'appeal appeals verified validate validation 2fa kyc sso www')
    .split(/\s+/),
);

/** Damerau-Levenshtein distance (optimal string alignment), with an early cut-off. */
export function editDistance(a: string, b: string, max = 3): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => {
    const row = new Array<number>(b.length + 1).fill(0);
    row[0] = i;
    return row;
  });
  for (let j = 0; j <= b.length; j++) d[0]![j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, d[i - 2]![j - 2]! + 1);
      d[i]![j] = v;
    }
  }
  return d[a.length]![b.length]!;
}

/**
 * Minimum brand-name length for edit-distance matching, so short common words
 * aren't flagged (the candidate may be one shorter, e.g. "amazn").
 */
export const TYPO_MIN_LEN = 6;
const LOOSE_MIN_LEN = 5;

// Country endings we accept for `country` brands. Abused free/cheap ccTLDs are excluded.
const ABUSED_CC = new Set(['tk', 'ml', 'ga', 'cf', 'gq', 'cc', 'pw', 'ws', 'su', 'co', 'cm', 'ly', 'to', 'io', 'me', 'gg', 'st', 'vg', 'la', 'nu']);
function isCountrySuffix(suffix: string): boolean {
  const parts = suffix.split('.');
  const cc = parts[parts.length - 1] ?? '';
  if (cc.length !== 2 || ABUSED_CC.has(cc)) return false;
  if (parts.length === 1) return true;
  return parts.length === 2 && ['co', 'com', 'ne', 'or', 'org', 'net', 'gov'].includes(parts[0] ?? '');
}

function allNames(brand: Brand): string[] {
  return [...new Set([...brand.keywords, ...officialLabels(brand)])];
}

/** True if `host` belongs to one of the brand's official domains. */
export function isOfficial(brand: Brand, host: string, label: string | null, suffix: string | null): boolean {
  if (brand.domains.some((d) => hostIsOrUnder(host, d))) return true;
  if (brand.country && label && suffix && officialLabels(brand).includes(label) && isCountrySuffix(suffix)) return true;
  return false;
}

export function officialBrandFor(host: string, label: string | null, suffix: string | null): Brand | null {
  return BRANDS.find((b) => isOfficial(b, host, label, suffix)) ?? null;
}

// Ordinary words one edit away from a brand name; never flagged as typosquats.
const COMMON_WORDS = new Set(['discard', 'discards', 'revolt', 'revolts', 'ledges', 'ledgers', 'hedger', 'outlooks', 'googly', 'apples', 'steams', 'stream', 'chaser', 'chases', 'adobes', 'metals', 'meter', 'ledge', 'lloyd']);

function isTypo(token: string, name: string): boolean {
  if (token === name || COMMON_WORDS.has(token)) return false;
  if (name.length >= LOOSE_MIN_LEN && token.length >= LOOSE_MIN_LEN && looseSkeleton(token) === looseSkeleton(name)) return true;
  if (name.length < TYPO_MIN_LEN || token.length < TYPO_MIN_LEN - 1) return false;
  const limit = name.length >= 9 ? 2 : 1;
  return editDistance(token, name, limit) <= limit;
}

function containsAsWord(token: string, kw: string, strict: boolean): boolean {
  if (token === kw) return true;
  if (!token.includes(kw)) return false;
  if (!strict && kw.length >= 5) return true;
  if (token.startsWith(kw) && FILLER.has(token.slice(kw.length))) return true;
  if (token.endsWith(kw) && FILLER.has(token.slice(0, token.length - kw.length))) return true;
  return false;
}

const isKnownName = (token: string) => BRANDS.some((b) => allNames(b).includes(token));

export interface BrandInput {
  hostAscii: string;
  hostUnicode: string;
  registrable: string | null;
  registrableUnicode: string | null;
  label: string | null;
  suffix: string | null;
  subdomainUnicode: string;
  /** Decoded path + query + fragment, lowercased. */
  rest: string;
  /** True if the path/query also contains bait words such as "login". */
  restHasBait: boolean;
}

/**
 * Compare a host against the bundled brand list. Returns the strongest single hit:
 * official > confusable > typosquat/other-tld/plus-words > in-subdomain > in-path.
 */
export function checkBrands(i: BrandInput): BrandHit | null {
  const official = officialBrandFor(i.hostAscii, i.label, i.suffix);
  if (official) return { brand: official, signal: 'official', evidence: i.registrable ?? i.hostAscii };

  // 1. Look-alike letters that spell a brand ("pаypal.com" with a Cyrillic а).
  if (i.registrableUnicode && hasNonAscii(i.registrableUnicode)) {
    const sk = skeleton(i.registrableUnicode);
    const skLabel = sk.split('.')[0] ?? '';
    for (const b of BRANDS) {
      if (b.domains.includes(sk) || allNames(b).includes(skLabel) || allNames(b).some((n) => n.length >= 5 && isTypo(skLabel, n))) {
        return { brand: b, signal: 'confusable', evidence: i.registrableUnicode };
      }
    }
  }

  const label = (i.registrableUnicode && hasNonAscii(i.registrableUnicode) ? skeleton(i.registrableUnicode).split('.')[0] : i.label) ?? '';
  const tokens = [label, ...label.split('-').filter(Boolean)];

  // 2. The registrable domain itself.
  if (label) {
    for (const b of BRANDS) {
      const names = allNames(b);
      if (names.includes(label)) return { brand: b, signal: 'other-tld', evidence: i.registrable ?? label };
    }
    for (const b of BRANDS) {
      for (const name of allNames(b)) {
        if (tokens.some((t) => !isKnownName(t) && isTypo(t, name))) return { brand: b, signal: 'typosquat', evidence: i.registrable ?? label };
      }
    }
    for (const b of BRANDS) {
      for (const kw of b.keywords) {
        if (tokens.some((t) => containsAsWord(t, kw, Boolean(b.strict)))) return { brand: b, signal: 'plus-words', evidence: i.registrable ?? label };
      }
    }
  }

  // 3. Brand in a subdomain of someone else's domain ("paypal.com.secure-login.xyz").
  if (i.subdomainUnicode) {
    const sub = skeleton(i.subdomainUnicode);
    const subTokens = sub.split(/[.-]/).filter(Boolean);
    for (const b of BRANDS) {
      const hit =
        b.domains.some((d) => d.includes('.') && sub.includes(d)) ||
        b.keywords.some((kw) => subTokens.some((t) => containsAsWord(t, kw, Boolean(b.strict)))) ||
        allNames(b).some((n) => n.length >= LOOSE_MIN_LEN && subTokens.some((t) => !isKnownName(t) && isTypo(t, n)));
      if (hit) return { brand: b, signal: 'in-subdomain', evidence: i.subdomainUnicode };
    }
  }

  // 4. Brand in the path/query of someone else's site ("example.com/paypal/login").
  //    A bare brand word in a path (a news article about Amazon) is not enough on its
  //    own: it must be an official domain name, or appear alongside bait words.
  if (i.rest) {
    const restTokens = i.rest.split(/[^a-z0-9]+/).filter(Boolean);
    for (const b of BRANDS) {
      const hit =
        b.domains.some((d) => d.includes('.') && d.length >= 6 && i.rest.includes(d)) ||
        (i.restHasBait && !b.strict && b.keywords.some((kw) => kw.length >= 5 && restTokens.includes(kw)));
      if (hit) return { brand: b, signal: 'in-path', evidence: i.rest.slice(0, 80) };
    }
  }
  return null;
}
