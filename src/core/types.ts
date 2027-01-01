export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info';
export type Verdict = 'Looks OK' | 'Be careful' | 'Likely scam';
export const VERDICTS: readonly Verdict[] = ['Looks OK', 'Be careful', 'Likely scam'];

/** Highlight families. Each has its own underline style and legend entry in the UI. */
export type Category = 'playbook' | 'tactic' | 'payment' | 'contact' | 'link' | 'trick' | 'info';

/** A range of the ORIGINAL message, in UTF-16 code units, always on code-point boundaries. */
export interface Span {
  start: number;
  end: number;
}

/** One fired check. */
export interface Finding {
  id: FindingId;
  severity: Severity;
  category: Category;
  weight: number;
  title: string;
  /** Instance-specific, plain-English "why it matters". */
  detail: string;
  /** Technical details (what matched, and where), for the collapsible section. */
  technical: string;
  /** Parts of the message that triggered it (may be empty). */
  spans: Span[];
}

export type PlaybookId =
  | 'otp-theft'
  | 'safe-account'
  | 'sextortion'
  | 'hi-mum'
  | 'job-task'
  | 'tech-support'
  | 'prize'
  | 'crypto'
  | 'romance-investment'
  | 'marketplace'
  | 'parcel-fee'
  | 'toll-fine'
  | 'tax'
  | 'utility'
  | 'rental'
  | 'benefits'
  | 'account-suspension'
  | 'charity';

export type FindingId =
  | `playbook-${PlaybookId}`
  // B. manipulation tactics
  | 'share-code'
  | 'remote-access'
  | 'secrecy'
  | 'threat'
  | 'too-good'
  | 'move-app'
  | 'urgency'
  | 'authority'
  | 'emotional'
  | 'personal-details'
  // C. payment red flags
  | 'safe-account-transfer'
  | 'gift-card'
  | 'crypto-payment'
  | 'crypto-wallet'
  | 'release-fee'
  | 'payment-app'
  | 'bank-details'
  // D. sender and contact signals
  | 'brand-link-mismatch'
  | 'freemail-company'
  | 'premium-rate'
  | 'intl-number'
  | 'reply-bait'
  // E. links
  | 'link-dangerous-scheme'
  | 'link-confusable-brand'
  | 'link-lookalike'
  | 'link-userinfo'
  | 'link-ip'
  | 'link-shortener'
  | 'link-risky-tld'
  | 'link-official'
  // F. text tricks
  | 'obfuscated-brand'
  | 'homoglyph'
  | 'invisible-chars'
  | 'shouting'
  // info
  | 'claims-brand'
  | 'safety-advice'
  | 'no-signals';
