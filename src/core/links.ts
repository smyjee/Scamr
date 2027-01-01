import { parse } from 'tldts';
import { checkBrands, officialBrandFor, type BrandHit } from './brandcheck';
import type { Brand } from './brands';
import { domainInfo } from './domain';
import { isIPv4 } from './ip';
import { toUnicodeHost } from './punycode';
import { CRITICAL_SCHEMES } from './schemes';
import { isShortener } from './shorteners';
import { findBaitWords, RISKY_TLDS } from './tlds';
import { tokens } from './normalize';

// Links are extracted with a linear token scanner (split on whitespace, trim
// punctuation, then check each token), adapted from Linkr's extractor. Scamr
// never opens, fetches, previews or expands any of them.

export interface LinkInfo {
  /** The link as written in the message. */
  raw: string;
  start: number;
  end: number;
  scheme: string;
  /** Host as parsed (ASCII / punycode), empty for dangerous non-web schemes. */
  host: string;
  hostUnicode: string;
  /** Registrable domain (eTLD+1), Unicode form, or null (IPs). */
  registrable: string | null;
  suffix: string | null;
  isIp: boolean;
  userinfo: string;
  shortener: boolean;
  riskyTld: boolean;
  dangerous: boolean;
  official: Brand | null;
  brandHit: BrandHit | null;
}

export const MAX_LINKS = 20;

const LEADING = /^[<([{"'“‘«]{1,8}/u;
const TRAILING = /[.,;:!?'"’”»)\]}>]{1,8}$/u;
const SCHEME = /^([a-z][a-z0-9+.-]{1,31}):/i;
const HOST_CHARS = /^[\p{L}\p{N}.-]{1,253}$/u;

/** Undo "defanging" used when sharing scam links: hxxp://, [.], (.), [:] (from Linkr). */
export function refang(s: string): string {
  return s
    .replace(/\bhxxp(s?):\/\//gi, 'http$1://')
    .replace(/\bhxxp(s?)\[:\]\/\//gi, 'http$1://')
    .replace(/\[\.\]|\(\.\)|\{\.\}|\[dot\]/gi, '.')
    .replace(/\[:\]/g, ':');
}

/** Exported for the ReDoS test. */
export const LINK_PATTERNS = { LEADING, TRAILING, SCHEME, HOST_CHARS } as const;

function trimToken(value: string, start: number): { value: string; start: number } {
  let v = value;
  let s = start;
  const lead = LEADING.exec(v);
  if (lead) {
    v = v.slice(lead[0].length);
    s += lead[0].length;
  }
  // Trim trailing punctuation one character at a time, keeping a closing
  // parenthesis that balances one inside the URL (Wikipedia-style links).
  for (let i = 0; i < 8 && TRAILING.test(v); i++) {
    if (v.endsWith(')') && (v.match(/\(/g)?.length ?? 0) >= (v.match(/\)/g)?.length ?? 0)) break;
    v = v.slice(0, -1);
  }
  return { value: v, start: s };
}

function plausibleHost(host: string): boolean {
  if (!host.includes('.') || !HOST_CHARS.test(host)) return false;
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) return isIPv4(host);
  if (/^[\d.]+$/.test(host)) return false; // prices, versions, dates
  const r = parse(host.toLowerCase(), { allowPrivateDomains: true, extractHostname: false });
  return Boolean(r.domain && (r.isIcann || r.isPrivate));
}

interface Candidate {
  raw: string;
  start: number;
  href: string;
  scheme: string;
  dangerous: boolean;
}

function candidate(value: string, start: number): Candidate | null {
  const token = refang(value);
  const sm = SCHEME.exec(token);
  if (sm) {
    const scheme = sm[1]!.toLowerCase();
    const rest = token.slice(sm[0].length);
    if (CRITICAL_SCHEMES.has(scheme)) {
      const plausible = scheme === 'data' ? /^[a-z]{2,20}\/[a-z0-9.+-]{1,40}[;,]/i.test(rest) : scheme === 'file' || scheme === 'blob' ? rest.startsWith('//') || rest.startsWith('http') : rest.length >= 3;
      return plausible ? { raw: value, start, href: token, scheme, dangerous: true } : null;
    }
    if (scheme === 'http' || scheme === 'https') return rest.startsWith('//') ? { raw: value, start, href: token, scheme, dangerous: false } : null;
    return null; // tel:, mailto:, sms: and app links are not web links
  }
  if (token.length < 4) return null;
  const at = token.indexOf('@');
  const slash = token.search(/[/?#]/);
  // "name@example.com" is an email address; "paypal.com@evil.top/login" is a disguised link.
  if (at >= 0 && (slash < 0 || slash < at)) return null;
  const hostPart = (at >= 0 ? token.slice(at + 1) : token).split(/[/?#]/)[0]!.split(':')[0]!.replace(/\.$/, '');
  if (!plausibleHost(hostPart)) return null;
  return { raw: value, start, href: `http://${token}`, scheme: 'http', dangerous: false };
}

export function extractLinks(text: string): LinkInfo[] {
  const out: LinkInfo[] = [];
  for (const tok of tokens(text)) {
    if (out.length >= MAX_LINKS) break;
    if (tok.value.length > 4096) continue;
    const { value, start } = trimToken(tok.value, tok.start);
    if (!value) continue;
    const c = candidate(value, start);
    if (c) out.push(describe(c));
  }
  return out;
}

function describe(c: Candidate): LinkInfo {
  const base: LinkInfo = {
    raw: c.raw, start: c.start, end: c.start + c.raw.length, scheme: c.scheme, host: '', hostUnicode: '', registrable: null, suffix: null,
    isIp: false, userinfo: '', shortener: false, riskyTld: false, dangerous: c.dangerous, official: null, brandHit: null,
  };
  if (c.dangerous) return base;
  let url: URL;
  try {
    url = new URL(c.href);
  } catch {
    return base;
  }
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  const d = domainInfo(host);
  const hostUnicode = toUnicodeHost(host);
  const registrableUnicode = d.registrable ? toUnicodeHost(d.registrable) : null;
  let rest = '';
  try {
    rest = decodeURIComponent(`${url.pathname}${url.search}${url.hash}`).toLowerCase();
  } catch {
    rest = `${url.pathname}${url.search}${url.hash}`.toLowerCase();
  }
  const official = d.isIp ? null : officialBrandFor(host, d.label, d.publicSuffix);
  const brandHit = d.isIp
    ? null
    : checkBrands({
        hostAscii: host,
        hostUnicode,
        registrable: d.registrable,
        registrableUnicode,
        label: d.label,
        suffix: d.publicSuffix,
        subdomainUnicode: toUnicodeHost(d.subdomain),
        rest,
        restHasBait: findBaitWords(rest).length > 0,
      });
  const tld = (d.publicSuffix ?? '').split('.').pop() ?? '';
  return {
    ...base,
    host,
    hostUnicode,
    registrable: registrableUnicode,
    suffix: d.publicSuffix,
    isIp: d.isIp,
    userinfo: url.username ? decodeSafe(url.username) + (url.password ? ':…' : '') : '',
    shortener: isShortener(host, d.registrable),
    riskyTld: !official && RISKY_TLDS.has(tld),
    official,
  brandHit: brandHit && brandHit.signal !== 'official' ? brandHit : null,
  };
}

function decodeSafe(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

/** What a person should read as "where this link really goes". */
export function realDestination(l: LinkInfo): string {
  if (l.dangerous) return `${l.scheme}: link`;
  return l.registrable ?? l.hostUnicode ?? l.host;
}
