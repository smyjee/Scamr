import { config } from './config';

// The only anchors Scamr ever creates. Nothing from the message is ever made
// clickable: links in the message are shown as text. An anchor may only point
// to Scamr's own configured sites (Linkr, the portfolio) or to an official
// reporting page from the static table in src/core/report-channels.ts.
const allowed = new Set<string>();

/** Register official, static URLs that may be rendered as links. */
export function allowLinks(urls: Iterable<string>): void {
  for (const u of urls) allowed.add(u);
}

function permitted(href: string): boolean {
  if (allowed.has(href)) return true;
  const bases = [config.linkrUrl, config.portfolioUrl].filter(Boolean);
  return bases.some((b) => href === b || href.startsWith(`${b.replace(/#.*$/, '')}#`));
}

export function safeAnchor(href: string, text: string, opts: { newTab?: boolean; className?: string } = {}): HTMLAnchorElement | null {
  if (!permitted(href)) return null;
  const a = document.createElement('a');
  a.href = href; // allowlisted static or build-time URL, never text from the message
  a.rel = 'noopener noreferrer';
  a.referrerPolicy = 'no-referrer';
  if (opts.newTab) a.target = '_blank';
  if (opts.className) a.className = opts.className;
  a.textContent = text;
  return a;
}

/** Linkr receives the link in the URL fragment, which is never sent to a server. */
export function linkrHref(link: string): string | null {
  if (!config.linkrUrl) return null;
  return `${config.linkrUrl.replace(/#.*$/, '')}#url=${encodeURIComponent(link)}`;
}
