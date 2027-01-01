import { BRANDS, type Brand, type BrandKind } from './brands';
import { findEmails, findPhones, findWallets, isForeignNumber, type EmailHit, type PhoneHit, type Region, type WalletHit } from './contacts';
import { CUES, type CueName } from './cues';
import { DISCLAIMER, FINDINGS, MAX_INPUT } from './findings';
import { extractLinks, realDestination, type LinkInfo } from './links';
import { normalize, toSpan, type Normalized } from './normalize';
import { PLAYBOOKS_INFO, type PlaybookInfo } from './playbook-info';
import { matchPlaybooks, PLAYBOOK_RULES, type Signal } from './playbooks';
import { compile, hits, isNegated, type Hit } from './patterns';
import { scoreFindings } from './score';
import { findHomoglyphs, findInvisible, findObfuscated, findShouting } from './tricks';
import type { Finding, FindingId, PlaybookId, Span, Verdict } from './types';

export class InputTooLongError extends Error {
  constructor(readonly length: number) {
    super(`Messages can be up to ${MAX_INPUT.toLocaleString('en-GB')} characters. This one has ${length.toLocaleString('en-GB')}.`);
    this.name = 'InputTooLongError';
  }
}

export interface BrandMention {
  brand: Brand;
  span: Span;
}

export type SummaryPart = string | { strong: string };

export interface Report {
  text: string;
  findings: Finding[];
  score: number;
  verdict: Verdict;
  critical: boolean;
  playbook: { id: PlaybookId; info: PlaybookInfo } | null;
  alsoResembles: PlaybookId[];
  /** The brand or organisation the message appears to impersonate, if any. */
  brand: Brand | null;
  mentions: BrandMention[];
  links: LinkInfo[];
  phones: PhoneHit[];
  emails: EmailHit[];
  wallets: WalletHit[];
  summary: SummaryPart[];
  disclaimer: string;
}

export interface AnalyzeOptions {
  /** The reader's region, used to decide whether a phone number is "international". */
  region?: Region;
}

// ---- brand mentions in the text ----------------------------------------------------
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const SAYS_INDEX = new Map<string, Brand>();
const SAYS_CASED_INDEX = new Map<string, Brand>();
for (const b of BRANDS) {
  for (const p of b.says ?? []) if (!SAYS_INDEX.has(p)) SAYS_INDEX.set(p, b);
  for (const p of b.SAYS ?? []) if (!SAYS_CASED_INDEX.has(p)) SAYS_CASED_INDEX.set(p, b);
}
const byLength = (a: string, b: string) => b.length - a.length;
export const BRAND_PATTERN = compile([...SAYS_INDEX.keys()].sort(byLength).map(esc));
export const BRAND_CASED_PATTERN = new RegExp(`(?<![\\p{L}\\p{N}])(?:${[...SAYS_CASED_INDEX.keys()].sort(byLength).map(esc).join('|')})(?![\\p{L}\\p{N}])`, 'gu');

function brandMentions(n: Normalized, exclude: (s: Span) => boolean): BrandMention[] {
  const out: BrandMention[] = [];
  for (const h of hits(n.text, BRAND_PATTERN, 40)) {
    const brand = SAYS_INDEX.get(h.text.replace(/\s/g, ' '));
    const span = toSpan(n, h.start, h.end);
    if (brand && !exclude(span)) out.push({ brand, span });
  }
  BRAND_CASED_PATTERN.lastIndex = 0;
  for (let m = BRAND_CASED_PATTERN.exec(n.original); m && out.length < 60; m = BRAND_CASED_PATTERN.exec(n.original)) {
    const brand = SAYS_CASED_INDEX.get(m[0]);
    const span = { start: m.index, end: m.index + m[0].length };
    if (brand && !exclude(span)) out.push({ brand, span });
  }
  return out.sort((a, b) => a.span.start - b.span.start);
}

// ---- helpers -------------------------------------------------------------------------
/** Cues that don't count when negated ("we will never ask you to move money to a safe account"). */
const NEGATABLE: ReadonlySet<string> = new Set(['urgency', 'giftCard', 'cryptoPay', 'remoteAccess', 'threat', 'safeMove', 'paymentApp', 'moveApp', 'accountLocked', 'releaseWords', 'personalDetails']);
/** Links that open a chat in another messaging app. */
const MESSENGER_DOMAINS: ReadonlySet<string> = new Set(['t.me', 'telegram.me', 'telegram.dog', 'wa.me', 'signal.me', 'line.me', 'viber.me']);
const overlaps = (a: Span, b: Span) => a.start < b.end && b.start < a.end;
const quote = (text: string, spans: readonly Span[], max = 6) =>
  [...new Set(spans.map((s) => text.slice(s.start, s.end).replace(/\s+/g, ' ').trim()))]
    .filter(Boolean)
    .slice(0, max)
    .map((s) => `"${s.length > 60 ? `${s.slice(0, 57)}…` : s}"`)
    .join(', ');

/** Kinds of brand people are most often tricked by (used for "pretending to be"). */
const IMPERSONATED_KINDS: ReadonlySet<BrandKind> = new Set(['bank', 'payment', 'courier', 'government', 'tax', 'toll', 'telecom', 'utility', 'tech', 'shop', 'crypto']);

/** Which brand kinds each playbook usually impersonates (for naming the brand in the summary). */
const PLAYBOOK_KINDS: Partial<Record<PlaybookId, readonly BrandKind[]>> = {
  'parcel-fee': ['courier'], 'toll-fine': ['toll', 'government'], tax: ['tax', 'government'], 'safe-account': ['bank', 'payment'], 'tech-support': ['tech'],
  utility: ['utility', 'telecom'], benefits: ['government'], 'account-suspension': ['bank', 'payment', 'tech', 'shop', 'telecom', 'social'], 'otp-theft': ['bank', 'social', 'payment'],
};

function smallFee(n: Normalized, moneyHits: readonly Hit[]): Hit[] {
  return moneyHits.filter((h) => {
    const value = Number(h.text.replace(/[^\d.]/g, '').replace(/^\.+|\.+$/g, ''));
    if (!Number.isFinite(value) || value <= 0) return false;
    const rupees = /₹|rs|inr|rupees/.test(h.text);
    return rupees ? value <= 200 : value <= 5;
  }).filter((h) => h.end <= n.text.length);
}

// ---- the engine ------------------------------------------------------------------------
export function analyze(text: string, options: AnalyzeOptions = {}): Report {
  if (text.length > MAX_INPUT) throw new InputTooLongError(text.length);
  const n = normalize(text);
  const links = extractLinks(text);
  const emails = findEmails(n);
  const phones = findPhones(n).filter((p) => !links.some((l) => overlaps(toSpan(n, p.hit.start, p.hit.end), l)));
  const wallets = findWallets(text);
  const linkSpans: Span[] = links.map((l) => ({ start: l.start, end: l.end }));
  const emailSpans: Span[] = emails.map((e) => toSpan(n, e.hit.start, e.hit.end));
  const blocked = [...linkSpans, ...emailSpans];
  const inBlocked = (s: Span) => blocked.some((b) => overlaps(s, b));

  // Cue hits in original coordinates (words inside links and email addresses are not counted).
  const cueHits = new Map<CueName, Array<{ hit: Hit; span: Span }>>();
  for (const name of Object.keys(CUES) as CueName[]) {
    const list = hits(n.text, CUES[name])
      .map((hit) => ({ hit, span: toSpan(n, hit.start, hit.end) }))
      .filter((x) => !inBlocked(x.span));
    if (list.length) cueHits.set(name, list);
  }
  const spansOf = (name: CueName, filter: (h: Hit) => boolean = () => true) => (cueHits.get(name) ?? []).filter((x) => filter(x.hit)).map((x) => x.span);
  const live = (h: Hit) => !isNegated(n, h);

  // Requests for codes that are really advice ("never share this code") don't count.
  // Gift card codes are a payment request (gift-card), not a login code.
  const giftContext = (h: Hit) => /gift ?cards?|vouchers?|steam|google play|itunes/.test(n.text.slice(Math.max(0, h.start - 60), h.end + 40));
  const shareLive = spansOf('shareCode', (h) => live(h) && !giftContext(h));
  const shareNegated = spansOf('shareCode', (h) => !live(h));
  // "Don't tell anyone your code" is advice, not secrecy.
  const secrecy = spansOf('secrecy', (h) => !/^[ \n]{0,3}(?:your |this |the |my )?(?:\d-digit |one-time |verification |security )?(?:code|otp|pin|password|passcode|details)/.test(n.text.slice(h.end, h.end + 40)) && !/(?:code|otp|pin|password|passcode)/.test(n.text.slice(Math.max(0, h.start - 30), h.start)));

  const mentions = brandMentions(n, inBlocked);
  const kinds = new Set(mentions.map((m) => m.brand.kind));
  const riskyLinks = links.filter((l) => l.dangerous || !l.official);

  const signalSpans = (s: Signal): Span[] => {
    if (s.startsWith('brand:')) return mentions.filter((m) => m.brand.kind === s.slice(6)).map((m) => m.span);
    switch (s) {
      case 'riskyLink': return riskyLinks.map((l) => ({ start: l.start, end: l.end }));
      case 'phone': return phones.map((p) => toSpan(n, p.hit.start, p.hit.end));
      case 'wallet': return wallets.map((w) => ({ start: w.start, end: w.end }));
      case 'shareCodeLive': return shareLive;
      case 'freemail': return emails.filter((e) => e.freemail).map((e) => toSpan(n, e.hit.start, e.hit.end));
      case 'secrecy': return secrecy;
      case 'shareCode': return shareLive;
      default: return spansOf(s as CueName, NEGATABLE.has(s) ? live : undefined);
    }
  };
  const present = (s: Signal) => (s.startsWith('brand:') ? kinds.has(s.slice(6) as BrandKind) : signalSpans(s).length > 0);

  const findings: Finding[] = [];
  const add = (id: FindingId, spans: Span[], technical: string, detail = FINDINGS[id].explanation, weight = FINDINGS[id].weight) => {
    const def = FINDINGS[id];
    findings.push({ id, severity: def.severity, category: def.category, weight, title: def.title, detail, technical, spans });
  };
  const addCue = (id: FindingId, spans: Span[], label = 'Matched') => {
    if (spans.length) add(id, spans, `${label}: ${quote(text, spans)}.`);
  };

  // A. Playbooks: only the strongest one scores; the others are named.
  const matches = matchPlaybooks(present).sort(
    (a, b) => b.strength - a.strength || PLAYBOOKS_INFO[b.id].weight - PLAYBOOKS_INFO[a.id].weight || PLAYBOOK_RULES.findIndex((p) => p.id === a.id) - PLAYBOOK_RULES.findIndex((p) => p.id === b.id),
  );
  const primary = matches[0] ?? null;
  const alsoResembles = matches.slice(1).map((m) => m.id);
  if (primary) {
    const info = PLAYBOOKS_INFO[primary.id];
    const spans = primary.signals.flatMap(signalSpans);
    const also = alsoResembles.length ? ` It also has features of: ${alsoResembles.map((id) => PLAYBOOKS_INFO[id].name).join(', ')}.` : '';
    add(`playbook-${primary.id}`, spans, `Matched signals: ${primary.signals.join(', ')}. Words: ${quote(text, spans, 8)}.${also}`, `How it works: ${info.howItWorks} What they want next: ${info.wantsNext}`);
  }

  // B. Tactics.
  addCue('share-code', shareLive);
  addCue('remote-access', signalSpans('remoteAccess'));
  addCue('secrecy', secrecy);
  addCue('threat', signalSpans('threat'));
  addCue('too-good', spansOf('tooGood'));
  const messengerLinks = links.filter((l) => l.registrable && MESSENGER_DOMAINS.has(l.registrable)).map((l) => ({ start: l.start, end: l.end }));
  addCue('move-app', [...signalSpans('moveApp'), ...messengerLinks]);
  addCue('urgency', signalSpans('urgency'));
  const authority = [...spansOf('authority'), ...spansOf('fraudTeam')];
  addCue('authority', authority);
  addCue('emotional', spansOf('emotional'));
  addCue('personal-details', signalSpans('personalDetails'));

  // C. Payments.
  addCue('safe-account-transfer', signalSpans('safeMove'));
  addCue('gift-card', signalSpans('giftCard'));
  addCue('crypto-payment', signalSpans('cryptoPay'));
  if (wallets.length) add('crypto-wallet', wallets.map((w) => ({ start: w.start, end: w.end })), wallets.map((w) => `${w.kind} address ${w.value.slice(0, 8)}…${w.value.slice(-4)}`).join('; ') + '.');
  const moneyHits = (cueHits.get('money') ?? []).map((x) => x.hit);
  const small = cueHits.has('fee') || cueHits.has('pay') ? smallFee(n, moneyHits) : [];
  const release = [...signalSpans('releaseWords'), ...(small.length && cueHits.has('fee') ? [...spansOf('fee'), ...small.map((h) => toSpan(n, h.start, h.end))] : [])];
  addCue('release-fee', release);
  addCue('payment-app', [...signalSpans('paymentApp'), ...spansOf('upiId'), ...spansOf('cashtag')]);
  addCue('bank-details', spansOf('bankDetails'));

  // D. Sender and contact signals.
  const impersonationMentions = mentions.filter((m) => IMPERSONATED_KINDS.has(m.brand.kind) || m.span.start < 100);
  const mismatched = riskyLinks.filter((l) => !l.dangerous);
  if (impersonationMentions.length && mismatched.length) {
    const brand = impersonationMentions[0]!.brand;
    const l = mismatched[0]!;
    add(
      'brand-link-mismatch',
      [impersonationMentions[0]!.span, ...mismatched.map((x) => ({ start: x.start, end: x.end }))],
      `Brand named: ${brand.name} (official: ${brand.domains.slice(0, 3).join(', ')}). Link domain: ${realDestination(l)}.`,
      `The message names ${brand.name}, but the link goes to ${realDestination(l)}, which is not a ${brand.name} website. ${FINDINGS['brand-link-mismatch'].explanation}`,
    );
  }
  const companyClaim = mentions.length > 0 || cueHits.has('orgWords') || cueHits.has('authority');
  const freemail = emails.filter((e) => e.freemail && !mentions.some((m) => m.brand.domains.includes(e.domain)));
  if (freemail.length && companyClaim) {
    add('freemail-company', freemail.map((e) => toSpan(n, e.hit.start, e.hit.end)), `Free email address: ${freemail.map((e) => e.address).join(', ')}.`);
  }
  const premium = phones.filter((p) => p.premium);
  if (premium.length) add('premium-rate', premium.map((p) => toSpan(n, p.hit.start, p.hit.end)), premium.map((p) => `${p.hit.text.trim()}: ${p.premium}`).join('; ') + '.', `This looks like ${premium[0]!.premium}. ${FINDINGS['premium-rate'].explanation}`);
  const foreign = phones.filter((p) => !p.premium && isForeignNumber(p, options.region));
  if (foreign.length) add('intl-number', foreign.map((p) => toSpan(n, p.hit.start, p.hit.end)), foreign.map((p) => `${p.hit.text.trim()} (country code +${p.countryCode})`).join('; ') + '.');
  addCue('reply-bait', spansOf('replyBait'));

  // E. Links (never opened).
  for (const l of links) {
    const span = [{ start: l.start, end: l.end }];
    const where = `Link: ${l.raw}. Scheme: ${l.scheme}. Host: ${l.hostUnicode || '(none)'}${l.hostUnicode !== l.host && l.host ? ` (${l.host})` : ''}. Registrable domain: ${l.registrable ?? '(none)'}. Ending: ${l.suffix ?? '(none)'}.`;
    if (l.dangerous) {
      add('link-dangerous-scheme', span, `${where}`);
      continue;
    }
    if (l.official) add('link-official', span, `${where} Official domain of ${l.official.name}.`, `This link goes to ${realDestination(l)}, an official ${l.official.name} website. Scamr did not open it. Going to the website or app yourself is still safest.`);
    if (l.brandHit) {
      const b = l.brandHit;
      const id: FindingId | null = b.signal === 'confusable' ? 'link-confusable-brand' : b.signal === 'in-path' ? null : 'link-lookalike';
      if (id) add(id, span, `${where} Brand check: ${b.signal} of ${b.brand.name} (evidence: ${b.evidence}).`, `This link goes to ${realDestination(l)}, not ${b.brand.name}. ${FINDINGS[id].explanation}`);
    }
    if (l.userinfo) add('link-userinfo', span, `${where} Text before "@": ${l.userinfo}.`, `Everything before the "@" ("${l.userinfo}") is ignored: this link really goes to ${realDestination(l)}. ${FINDINGS['link-userinfo'].explanation}`);
    if (l.isIp) add('link-ip', span, where);
    if (l.shortener) add('link-shortener', span, where);
    if (l.riskyTld) add('link-risky-tld', span, `${where} Ending ".${(l.suffix ?? '').split('.').pop()}".`);
  }

  // F. Text tricks.
  const obf = findObfuscated(text).filter((t) => !inBlocked(t.span));
  if (obf.length) add('obfuscated-brand', obf.map((t) => t.span), obf.map((t) => `"${t.token}" reads as "${t.reads}"${t.brand ? ` (${t.brand.name})` : ''}`).join('; ') + '.');
  const glyphs = findHomoglyphs(text).filter((t) => !inBlocked(t.span));
  if (glyphs.length) add('homoglyph', glyphs.map((t) => t.span), glyphs.map((t) => `"${t.token}" reads as "${t.reads}"${t.brand ? ` (${t.brand.name})` : ''}; code points ${[...t.token].filter((c) => /[^\p{ASCII}]/u.test(c)).slice(0, 4).map((c) => `U+${c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`).join(' ')}`).join('; ') + '.');
  const invisible = findInvisible(n);
  if (invisible.length) add('invisible-chars', invisible, `${n.hidden.length} invisible character(s), e.g. ${[...new Set(n.hidden.map((i) => `U+${text.codePointAt(i)!.toString(16).toUpperCase().padStart(4, '0')}`))].slice(0, 4).join(', ')}.`);
  const shouting = findShouting(text);
  if (shouting.length) add('shouting', shouting, `${shouting.length} words in capitals.`);

  // Information (no points).
  if (mentions.length) {
    const names = [...new Set(mentions.map((m) => m.brand.name))];
    add('claims-brand', mentions.map((m) => m.span), `Names: ${names.join(', ')}.`, `The message names ${names.join(', ')}. ${FINDINGS['claims-brand'].explanation}`);
  }
  const safety = [...spansOf('safety'), ...shareNegated];
  if (safety.length) add('safety-advice', safety, `Matched: ${quote(text, safety)}.`);
  if (!findings.some((f) => f.weight > 0 || f.severity === 'critical')) add('no-signals', [], 'No rules fired.');

  const { score, verdict, critical } = scoreFindings(findings);
  const playbook = primary ? { id: primary.id, info: PLAYBOOKS_INFO[primary.id] } : null;
  const brand = pickBrand(primary?.id ?? null, mentions, links, [...obf, ...glyphs]);

  const order: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };
  findings.sort((a, b) => (a.category === 'playbook' ? -1 : 0) - (b.category === 'playbook' ? -1 : 0) || order[a.severity]! - order[b.severity]! || b.weight - a.weight);

  return {
    text, findings, score, verdict, critical, playbook, alsoResembles, brand, mentions, links, phones, emails, wallets,
    summary: summarise(verdict, playbook?.info ?? null, brand, findings), disclaimer: DISCLAIMER,
  };
}

function pickBrand(playbook: PlaybookId | null, mentions: readonly BrandMention[], links: readonly LinkInfo[], tricks: ReadonlyArray<{ brand?: Brand }>): Brand | null {
  const wanted = playbook ? PLAYBOOK_KINDS[playbook] : undefined;
  if (wanted) {
    const m = mentions.find((x) => wanted.includes(x.brand.kind));
    if (m) return m.brand;
  }
  const fromLink = links.find((l) => l.brandHit)?.brandHit?.brand;
  if (fromLink) return fromLink;
  const fromTrick = tricks.find((t) => t.brand)?.brand;
  if (fromTrick) return fromTrick;
  // Without a playbook that says which kind of brand to expect, only name a brand the links also point at.
  const linked = mentions.find((m) => IMPERSONATED_KINDS.has(m.brand.kind) && links.some((l) => !l.official && !l.dangerous));
  return !playbook && linked ? linked.brand : null;
}

function summarise(verdict: Verdict, playbook: PlaybookInfo | null, brand: Brand | null, findings: readonly Finding[]): SummaryPart[] {
  const signs = findings.filter((f) => f.weight > 0 || f.severity === 'critical').length;
  if (playbook) {
    const parts: SummaryPart[] = [`This looks like ${/^a/i.test(playbook.name) ? 'an' : 'a'} `, { strong: playbook.name }];
    if (brand) parts.push(' pretending to be ', { strong: brand.name });
    parts.push('.');
    return parts;
  }
  if (brand && verdict !== 'Looks OK') return ['This message may be pretending to be ', { strong: brand.name }, ` and has ${signs} warning sign${signs === 1 ? '' : 's'}.`];
  if (verdict === 'Likely scam') return ['This message has ', { strong: signs === 1 ? 'a serious warning sign' : `${signs} warning signs` }, ' that are common in scams.'];
  if (verdict === 'Be careful') return ['This message has ', { strong: `${signs} warning sign${signs === 1 ? '' : 's'}` }, '. Check it with the sender another way before acting.'];
  if (signs) return ['Only minor warning signs were found. ', { strong: 'That is not a guarantee' }, '.'];
  return ['No common scam signs were found. ', { strong: 'That is not a guarantee' }, '.'];
}
