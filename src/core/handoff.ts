import { MAX_INPUT } from './limits';

/**
 * Text handed to Scamr by another app, read once at start-up:
 *  - `#text=…` in the URL fragment (Linkr's "Share to Scamr", or the share
 *    service worker's redirect). A fragment is never sent to any server.
 *  - `/share?title=…&text=…&url=…`, the PWA share target, when the share
 *    service worker is not installed yet.
 * The caller removes it from the address bar straight away with history.replaceState.
 */
export interface HandoffSource {
  hash: string;
  search: string;
  pathname: string;
}

export interface Handoff {
  text: string;
  /** True if the text was longer than Scamr checks and was cut. */
  truncated: boolean;
}

export function readHandoff(loc: HandoffSource): Handoff | null {
  let text: string | null = null;
  if (loc.hash.length > 1) {
    const params = new URLSearchParams(loc.hash.slice(1));
    if (params.has('text')) text = params.get('text') ?? '';
  }
  if (text === null && loc.pathname === '/share') {
    const params = new URLSearchParams(loc.search);
    const parts: string[] = [];
    for (const key of ['title', 'text', 'url']) {
      const v = (params.get(key) ?? '').trim();
      // Share sheets often repeat the link inside the text; keep it once.
      if (v && !parts.some((p) => p.includes(v))) parts.push(v);
    }
    text = parts.join('\n');
  }
  if (text === null) return null;
  const trimmed = text.trim();
  return { text: trimmed.slice(0, MAX_INPUT), truncated: trimmed.length > MAX_INPUT };
}
