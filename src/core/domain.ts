import { parse } from 'tldts';
import { toUnicodeHost } from './punycode';

export interface DomainInfo {
  /** Registrable domain (eTLD+1), ASCII. Null for IPs and bare suffixes like "localhost". */
  registrable: string | null;
  /** Registrable domain without its suffix, e.g. "paypal" for paypal.co.uk. */
  label: string | null;
  publicSuffix: string | null;
  subdomain: string;
  isIp: boolean;
  /** False when the ending is not in the Public Suffix List (ICANN or private). */
  knownSuffix: boolean;
}

/** Registrable domain via the bundled Public Suffix List (no network). Private suffixes are on. */
export function domainInfo(hostname: string): DomainInfo {
  const host = hostname.replace(/^\[|\]$/g, '');
  const r = parse(host, { allowPrivateDomains: true, extractHostname: false });
  return {
    registrable: r.domain,
    label: r.domainWithoutSuffix,
    publicSuffix: r.publicSuffix,
    subdomain: r.subdomain ?? '',
    isIp: Boolean(r.isIp) || host.includes(':'),
    knownSuffix: Boolean(r.isIcann || r.isPrivate),
  };
}

export function unicodeOf(host: string | null): string | null {
  return host ? toUnicodeHost(host) : null;
}

/** True if `host` is `domain` or a subdomain of it. */
export function hostIsOrUnder(host: string, domain: string): boolean {
  return host === domain || host.endsWith('.' + domain);
}
