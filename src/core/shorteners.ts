// Bundled list of public link shorteners that can point anywhere (copied from
// Linkr). Brand-only short domains that can only lead to the brand itself
// (youtu.be, wa.me) are treated as that brand's official domains instead.
// Scamr never expands them (that would mean visiting the link), so it explains
// that the destination is hidden instead.
export const SHORTENERS: ReadonlySet<string> = new Set([
  'bit.ly', 'bitly.com', 'bitly.ws', 'j.mp', 't.co', 'tinyurl.com', 'tiny.cc', 'tiny.one', 'goo.gl', 'g.co', 'ow.ly',
  'is.gd', 'v.gd', 'buff.ly', 'rebrand.ly', 'cutt.ly', 'shorturl.at', 't.ly', 's.id', 'rb.gy', 'lnkd.in', 'shorte.st',
  'adf.ly', 'bl.ink', 'snip.ly', 'tr.im', 'clck.ru', 'qr.ae', 'trib.al', 'urlz.fr', 'x.gd', 'shorturl.asia', 'ift.tt',
  'dlvr.it', 'soo.gd', 'surl.li', 'gg.gg', 'linktr.ee', 'qrco.de', 'qr.io', 'qrs.ly', 'short.gy', 'tinu.be', 'u.to',
  'aka.ms', 'fb.me', 'shorturl.gg', 'han.gl', 'me-qr.com',
  'l.ead.me', 'scnv.io', 'yourls.org', 'kutt.it', 'lc.chat', 'rotf.lol', 'y2u.be', '1url.com', 'zpr.io', 'hyperurl.co',
]);

export function isShortener(host: string, registrable: string | null): boolean {
  return SHORTENERS.has(host.replace(/^www\./, '')) || (registrable !== null && SHORTENERS.has(registrable));
}
