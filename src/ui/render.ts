import type { Report, SummaryPart } from '../core/analyze';
import { FINDINGS } from '../core/findings';
import { CATEGORY_NAMES, CATEGORY_PRIORITY, segments } from '../core/highlight';
import { realDestination, type LinkInfo } from '../core/links';
import type { Category, Finding, Verdict } from '../core/types';
import { append, h, type Child } from './dom';
import { linkrHref, safeAnchor } from './links';

// Every piece of the message is rendered with text nodes and createElement only.
// Nothing from the message is ever turned into a link, image or HTML.

const VERDICT_CLASS: Record<Verdict, string> = { 'Looks OK': 'ok', 'Be careful': 'careful', 'Likely scam': 'scam' };
const VERDICT_ICON: Record<Verdict, string> = { 'Looks OK': '✓', 'Be careful': '!', 'Likely scam': '✕' };
const SEVERITY_ICON: Record<Finding['severity'], string> = { critical: '✕', high: '✕', medium: '!', low: '!', info: 'i' };
const SEVERITY_NAME: Record<Finding['severity'], string> = { critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low', info: 'Info' };

export interface RenderOptions {
  /** Called with a container for optional extras (reporting, AI explanation). */
  slots?: Array<(slot: HTMLElement, report: Report) => void>;
}

function summaryLine(parts: readonly SummaryPart[]): HTMLElement {
  const p = h('p', { class: 'headline', 'data-testid': 'summary' });
  for (const part of parts) append(p, typeof part === 'string' ? part : h('strong', {}, part.strong));
  return p;
}

function verdictCard(r: Report): HTMLElement {
  const card = h('section', { class: `verdict ${VERDICT_CLASS[r.verdict]}`, 'data-verdict': r.verdict, 'aria-labelledby': 'verdict-title' });
  append(
    card,
    h('h2', { class: 'verdict-label', id: 'verdict-title', tabindex: '-1' }, h('span', { class: 'verdict-icon', 'aria-hidden': 'true' }, VERDICT_ICON[r.verdict]), r.verdict),
    summaryLine(r.summary),
  );
  if (r.playbook) {
    append(
      card,
      h('dl', { class: 'playbook', 'data-playbook': r.playbook.id },
        h('dt', {}, 'How this scam works'),
        h('dd', {}, r.playbook.info.howItWorks),
        h('dt', {}, 'What they want next'),
        h('dd', {}, r.playbook.info.wantsNext),
      ),
    );
  }
  const meterLabel = `Score ${r.score} out of 100`;
  append(
    card,
    h('div', { class: 'score-row' },
      h('meter', { min: '0', max: '100', low: '25', high: '60', optimum: '0', value: String(r.score), 'aria-label': meterLabel }),
      h('span', {}, meterLabel),
    ),
    h('p', { class: 'disclaimer' }, r.disclaimer),
  );
  return card;
}

function highlightedMessage(r: Report): HTMLElement {
  const card = h('section', { class: 'card', 'aria-labelledby': 'message-title' });
  append(card, h('h2', { id: 'message-title' }, 'The message, with warning signs marked'));
  const segs = segments(r.text, r.findings);
  const used = new Set(segs.map((s) => s.category).filter((c): c is Exclude<Category, 'info'> => c !== null && c !== 'info'));
  if (used.size) {
    const legend = h('ul', { class: 'legend', 'aria-label': 'Key' });
    for (const c of CATEGORY_PRIORITY) {
      if (used.has(c as Exclude<Category, 'info'>)) append(legend, h('li', {}, h('span', { class: `hl hl-${c} legend-swatch`, 'aria-hidden': 'true' }, 'Abc'), CATEGORY_NAMES[c as Exclude<Category, 'info'>]));
    }
    append(card, legend);
  } else {
    append(card, h('p', { class: 'note' }, 'Nothing in the message needed marking.'));
  }
  const view = h('div', { class: 'message-view', 'data-testid': 'message-view' });
  for (const s of segs) {
    if (!s.category) {
      append(view, s.text);
      continue;
    }
    const label = s.labels.join(', ');
    append(
      view,
      h('mark', { class: `hl hl-${s.category}`, 'data-cat': s.category, 'data-findings': s.findings.join(' ') },
        h('span', { class: 'visually-hidden' }, `Marked as ${label}: `),
        s.text,
      ),
    );
    // Scam-script words are marked by their wavy underline and the key; a tag on every one would crowd the message.
    if (s.category !== 'playbook') append(view, h('span', { class: `hl-tag hl-tag-${s.category}`, 'aria-hidden': 'true' }, label));
  }
  append(card, view);
  return card;
}

function linkSentence(l: LinkInfo, r: Report): Child[] {
  const where = realDestination(l);
  if (l.dangerous) return ['This is a ', h('strong', {}, `${l.scheme}:`), ' link, not a web page. It can run code or open hidden content.'];
  const claimed = l.brandHit?.brand ?? (l.official ? null : r.brand);
  if (l.official) return ['This link goes to ', h('strong', { 'data-testid': 'link-domain' }, where), `, an official ${l.official.name} website.`];
  if (l.userinfo) return ['This link really goes to ', h('strong', { 'data-testid': 'link-domain' }, where), ', not ', h('strong', {}, l.userinfo), '.'];
  if (claimed) return ['This link goes to ', h('strong', { 'data-testid': 'link-domain' }, where), ', not ', h('strong', {}, claimed.name), '.'];
  if (l.shortener) return ['This is a short link on ', h('strong', { 'data-testid': 'link-domain' }, where), '. Where it really leads is hidden.'];
  return ['This link goes to ', h('strong', { 'data-testid': 'link-domain' }, where), '.'];
}

function linksCard(r: Report): HTMLElement | null {
  if (!r.links.length) return null;
  const card = h('section', { class: 'card', 'aria-labelledby': 'links-title' });
  append(card, h('h2', { id: 'links-title' }, r.links.length === 1 ? 'The link in the message (not opened)' : 'Links in the message (not opened)'));
  const list = h('ul', { class: 'links' });
  for (const l of r.links) {
    const li = h('li', { class: 'link-item' });
    append(li, h('p', { class: 'link-sentence' }, ...linkSentence(l, r)), h('p', { class: 'url-text', 'data-testid': 'link-text' }, l.raw));
    const href = l.dangerous ? null : linkrHref(l.raw);
    const a = href ? safeAnchor(href, 'Check this link in Linkr', { newTab: true, className: 'secondary-button linkr-button' }) : null;
    if (a) append(li, a, h('p', { class: 'note' }, 'Opens Linkr in a new tab with this link in the address fragment, which is never sent to a server. Linkr doesn\'t open the link either.'));
    append(list, li);
  }
  append(card, list, h('p', { class: 'note' }, 'Scamr shows links as text only and never opens them. Don\'t copy them into your browser; go to the company\'s website or app yourself.'));
  return card;
}

function findingsCard(r: Report): HTMLElement {
  const card = h('section', { class: 'card', 'aria-labelledby': 'findings-title' });
  append(card, h('h2', { id: 'findings-title' }, 'What Scamr found'));
  const list = h('ul', { class: 'reasons' });
  for (const f of r.findings) {
    const li = h('li', { class: `reason sev-${f.severity} cat-${f.category}`, 'data-finding': f.id });
    const details = h('details', { class: 'tech' },
      h('summary', {}, 'Technical details'),
      h('p', { class: 'tech-text' }, f.technical),
      h('p', { class: 'tech-text' }, `Rule ${f.id} · ${SEVERITY_NAME[f.severity]} · adds ${f.weight} point${f.weight === 1 ? '' : 's'}`),
    );
    append(
      li,
      h('span', { class: 'reason-icon', 'aria-hidden': 'true' }, SEVERITY_ICON[f.severity]),
      h('span', { class: 'reason-title' }, f.title, h('span', { class: 'sev-tag' }, SEVERITY_NAME[f.severity])),
      h('p', { class: 'reason-detail' }, h('span', { class: 'why' }, 'Why it matters: '), f.detail),
      h('div', { class: 'reason-more' }, details),
    );
    append(list, li);
  }
  append(card, list);
  return card;
}

const STEPS_RISKY = [
  'Don\'t reply, not even "STOP".',
  'Don\'t click or copy any link in it, and don\'t call any number in it.',
  'If it says it\'s from a company, bank or government body, contact them yourself through their official app or website, or a number you already trust (such as the one on your card).',
  'Don\'t pay anything, and never share a code, PIN or password.',
  'Report it (see below), then delete it.',
];
const STEPS_OK = [
  'Scamr found no common scam signs, but it can\'t be sure.',
  'If the message asks you to pay, log in or share details, check with the sender another way first.',
  'Go to websites and apps yourself rather than through links in messages.',
];
const IF_PAID = [
  'Call your bank now, using the number on your card or in its official app. Ask them to stop or recall the payment.',
  'If you paid with a gift card, contact the company that issued it straight away and keep the receipt.',
  'If you sent crypto, note the wallet address and the time, and report it to the police.',
  'Report it to the police or fraud service for your country (below). Keep the messages as evidence.',
];
const IF_SHARED = [
  'Change the password for that account straight away, and anywhere else you used it.',
  'Turn on two-step verification where you can.',
  'If you shared a bank code or card details, call your bank immediately.',
  'If you shared a WhatsApp code, open WhatsApp and re-register your number, then turn on two-step verification in Settings.',
  'If you installed a remote-access app (such as AnyDesk or TeamViewer), uninstall it, disconnect from the internet and get the device checked.',
];

function list(items: readonly string[], ordered = false): HTMLElement {
  const el = h(ordered ? 'ol' : 'ul', { class: 'plain-list' });
  for (const item of items) append(el, h('li', {}, item));
  return el;
}

function nextStepsCard(r: Report): HTMLElement {
  const card = h('section', { class: 'card', 'aria-labelledby': 'steps-title' });
  append(
    card,
    h('h2', { id: 'steps-title' }, 'What to do now'),
    list(r.verdict === 'Looks OK' ? STEPS_OK : STEPS_RISKY, true),
    h('h3', {}, 'If you already paid'),
    list(IF_PAID),
    h('h3', {}, 'If you shared a code, password or details'),
    list(IF_SHARED),
  );
  return card;
}

export function reportView(r: Report, opts: RenderOptions = {}): DocumentFragment {
  const frag = document.createDocumentFragment();
  append(frag, verdictCard(r), highlightedMessage(r), linksCard(r), findingsCard(r), nextStepsCard(r));
  for (const fill of opts.slots ?? []) {
    const slot = h('div', { class: 'slot' });
    fill(slot, r);
    if (slot.childNodes.length) append(frag, slot);
  }
  return frag;
}

/** Plain-language lines used when the optional AI explanation is unavailable. */
export function deterministicExplanation(r: Report): string[] {
  const lines = r.findings.filter((f) => f.weight > 0 || f.severity === 'critical').map((f) => `${FINDINGS[f.id].title}: ${f.detail}`);
  return lines.slice(0, 8);
}
