// IP-address hosts. The WHATWG URL parser normalises decimal (3232235777), hex
// (0xC0A80101) and octal (0300.0250.1.1) forms to dotted IPv4, so obfuscation
// is detected by comparing the raw host text from the input with the parsed one.

export const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

export function isIPv4(host: string): boolean {
  const m = IPV4.exec(host);
  return Boolean(m && m.slice(1).every((o) => Number(o) <= 255));
}

export function isIPv6(host: string): boolean {
  return /^\[[0-9a-f:.]+\]$/i.test(host);
}

/** True if the raw host text was a numeric/hex/octal form different from the dotted result. */
export function isObfuscatedIPv4(rawHost: string, parsedHost: string): boolean {
  if (!isIPv4(parsedHost)) return false;
  const raw = rawHost.toLowerCase().replace(/\.$/, '');
  if (raw === parsedHost) return false;
  // Only numeric-looking raw hosts (digits, dots, 0x). Percent-encoded forms are reported separately.
  return /^[0-9a-fx.]+$/.test(raw);
}

export type IpRange = 'loopback' | 'private' | 'link-local' | 'carrier-grade NAT' | 'unspecified' | null;

export function privateRange(host: string): IpRange {
  if (host === 'localhost' || host.endsWith('.localhost')) return 'loopback';
  if (isIPv6(host)) {
    const h = host.slice(1, -1).toLowerCase();
    if (h === '::1') return 'loopback';
    if (h === '::') return 'unspecified';
    if (/^f[cd]/.test(h)) return 'private';
    if (/^fe[89ab]/.test(h)) return 'link-local';
    const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(h);
    return mapped ? privateRange(mapped[1]!) : null;
  }
  const m = IPV4.exec(host);
  if (!m) return null;
  const [a, b] = [Number(m[1]), Number(m[2])];
  if (a === 127) return 'loopback';
  if (a === 0) return 'unspecified';
  if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) return 'private';
  if (a === 169 && b === 254) return 'link-local';
  if (a === 100 && b >= 64 && b <= 127) return 'carrier-grade NAT';
  return null;
}
