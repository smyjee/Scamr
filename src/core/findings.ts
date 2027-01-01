import { PLAYBOOKS_INFO } from './playbook-info';
import type { Category, FindingId, PlaybookId, Severity } from './types';

export interface FindingDef {
  severity: Severity;
  category: Category;
  /** Points added to the 0–100 score. Documented in docs/PRD.md (kept in sync by a unit test). */
  weight: number;
  title: string;
  /** Short label shown next to highlighted words, e.g. "Urgency". */
  label: string;
  /** Static, plain-English "why it matters". The AI endpoint uses only these server-side texts. */
  explanation: string;
}

const playbookDefs = Object.fromEntries(
  (Object.keys(PLAYBOOKS_INFO) as PlaybookId[]).map((id) => {
    const p = PLAYBOOKS_INFO[id];
    const def: FindingDef = {
      severity: 'high',
      category: 'playbook',
      weight: p.weight,
      title: `Matches the ${p.name} playbook`,
      label: 'Scam script',
      explanation: `${p.howItWorks} ${p.wantsNext}`,
    };
    return [`playbook-${id}`, def];
  }),
) as Record<`playbook-${PlaybookId}`, FindingDef>;

/**
 * The single source of truth for every check Scamr can report. The AI endpoint
 * accepts only these IDs (its allowlist) and uses these descriptions, never
 * client-supplied text.
 */
export const FINDINGS: Readonly<Record<FindingId, FindingDef>> = {
  ...playbookDefs,

  // B. Manipulation tactics
  'share-code': {
    severity: 'high', category: 'tactic', weight: 40, title: 'Asks for a code, PIN or password', label: 'Asks for code',
    explanation: 'The message asks you to share a one-time code, PIN, password or recovery phrase. These are the keys to your accounts. No genuine company, bank or friend will ever ask you for them.',
  },
  'remote-access': {
    severity: 'high', category: 'tactic', weight: 45, title: 'Asks you to install a remote-access app', label: 'Remote access',
    explanation: 'Apps like AnyDesk, TeamViewer or QuickSupport let someone else control your device and see your banking. Scammers ask you to install them so they can take your money while you watch.',
  },
  secrecy: {
    severity: 'medium', category: 'tactic', weight: 25, title: 'Asks you to keep it secret', label: 'Secrecy',
    explanation: 'Being told not to tell your bank, family or anyone else is a classic scam sign. It stops the people who would spot the scam from warning you.',
  },
  threat: {
    severity: 'medium', category: 'tactic', weight: 20, title: 'Threatens you', label: 'Threat',
    explanation: 'Threats of arrest, fines, court action or closing your account are used to scare you into acting before you think.',
  },
  'too-good': {
    severity: 'medium', category: 'tactic', weight: 20, title: 'Too good to be true', label: 'Too good',
    explanation: 'Guaranteed profits, free prizes and easy money for little work are bait. If you did not enter, you did not win.',
  },
  'move-app': {
    severity: 'medium', category: 'tactic', weight: 20, title: 'Asks you to move to another app', label: 'Move app',
    explanation: 'Scammers move you to WhatsApp, Telegram or similar apps, away from the platform where you met, because those chats are harder to monitor or report.',
  },
  urgency: {
    severity: 'low', category: 'tactic', weight: 15, title: 'Rushes you', label: 'Urgency',
    explanation: 'Deadlines like "within 24 hours" or "final notice" are meant to stop you from checking. Genuine organisations give you time.',
  },
  authority: {
    severity: 'low', category: 'tactic', weight: 15, title: 'Claims to be an authority', label: 'Authority',
    explanation: 'The message claims to come from the police, a government agency, a court or a bank\'s fraud team. Scammers borrow authority so you don\'t question them.',
  },
  emotional: {
    severity: 'low', category: 'tactic', weight: 10, title: 'Plays on your emotions', label: 'Emotion',
    explanation: 'Stories about emergencies, hospitals, loneliness or love are used to make you want to help quickly.',
  },

  'personal-details': {
    severity: 'medium', category: 'tactic', weight: 20, title: 'Asks for personal or ID details', label: 'Personal details',
    explanation: 'The message asks for things like your date of birth, ID or social security number, or card details. With these, scammers can steal your identity or empty your accounts.',
  },

  // C. Payment red flags
  'safe-account-transfer': {
    severity: 'high', category: 'payment', weight: 45, title: 'Asks you to move money to a "safe" account', label: 'Safe account',
    explanation: 'There is no such thing as a "safe account". Your bank will never ask you to move money to protect it. Anyone who does is a scammer.',
  },
  'gift-card': {
    severity: 'high', category: 'payment', weight: 40, title: 'Asks for payment in gift cards', label: 'Gift cards',
    explanation: 'Gift cards are like cash and cannot be traced or refunded. No real company, government or tax office takes payment in gift cards.',
  },
  'crypto-payment': {
    severity: 'medium', category: 'payment', weight: 30, title: 'Asks for payment in crypto', label: 'Crypto',
    explanation: 'Crypto payments are almost impossible to reverse. Demands to pay in Bitcoin or USDT, or at a Bitcoin ATM, are a strong scam sign.',
  },
  'crypto-wallet': {
    severity: 'medium', category: 'payment', weight: 30, title: 'Contains a crypto wallet address', label: 'Wallet',
    explanation: 'The message contains a cryptocurrency wallet address. Money sent there cannot be recovered.',
  },
  'release-fee': {
    severity: 'medium', category: 'payment', weight: 20, title: 'Asks for a small fee to release something', label: 'Small fee',
    explanation: 'A small "redelivery", "processing" or "release" fee is bait. The real aim is to get your card details.',
  },
  'payment-app': {
    severity: 'low', category: 'payment', weight: 10, title: 'Mentions an instant payment app', label: 'Payment app',
    explanation: 'Payments through apps like Zelle, Venmo, Cash App, PayPal Friends and Family, UPI or Interac e-Transfer are instant and hard to reverse. Fine between friends, risky with strangers.',
  },
  'bank-details': {
    severity: 'low', category: 'payment', weight: 15, title: 'Contains bank account details', label: 'Bank details',
    explanation: 'The message contains an account number, sort code, IBAN or similar. Scammers send their own account details so you pay them directly.',
  },

  // D. Sender and contact signals
  'brand-link-mismatch': {
    severity: 'high', category: 'contact', weight: 40, title: 'Link doesn\'t belong to the company named', label: 'Wrong website',
    explanation: 'The message names a company, but its link goes to a website that company does not own.',
  },
  'freemail-company': {
    severity: 'medium', category: 'contact', weight: 25, title: 'Company using a free email address', label: 'Free email',
    explanation: 'Real companies and government agencies use their own email domains, not Gmail, Yahoo or Outlook addresses.',
  },
  'premium-rate': {
    severity: 'medium', category: 'contact', weight: 25, title: 'Premium-rate or one-ring phone number', label: 'Costly number',
    explanation: 'Calling this kind of number can cost a lot per minute, and the scammer earns from the call.',
  },
  'intl-number': {
    severity: 'low', category: 'contact', weight: 10, title: 'Unexpected international number', label: 'Foreign number',
    explanation: 'The phone number is in another country. Local companies and agencies normally use local numbers.',
  },
  'reply-bait': {
    severity: 'low', category: 'contact', weight: 10, title: 'Asks you to reply', label: 'Reply bait',
    explanation: 'Replying (even "STOP") tells the sender your number is live, and some scams ask you to reply so their link becomes clickable.',
  },

  // E. Links (checked without ever being opened)
  'link-dangerous-scheme': {
    severity: 'critical', category: 'link', weight: 100, title: 'Dangerous link type', label: 'Dangerous link',
    explanation: 'This is not a normal web link. Link types like javascript:, data:, vbscript:, file: and blob: can run code or open hidden content.',
  },
  'link-confusable-brand': {
    severity: 'critical', category: 'link', weight: 100, title: 'Fake brand website made of look-alike letters', label: 'Fake website',
    explanation: 'The link\'s website name is built from letters of other alphabets so it looks identical to a real brand, but it is a different website.',
  },
  'link-lookalike': {
    severity: 'high', category: 'link', weight: 45, title: 'Look-alike website name', label: 'Look-alike link',
    explanation: 'The link uses a brand name with extra words, a misspelling, a different ending or a disguise in front of the real website. Brands do not need tricks like this; scammers do.',
  },
  'link-userinfo': {
    severity: 'high', category: 'link', weight: 45, title: 'Link hides its real address after "@"', label: 'Hidden address',
    explanation: 'Everything before an "@" in a web address is ignored. Scammers put a trusted name there so the link seems to go somewhere it doesn\'t.',
  },
  'link-ip': {
    severity: 'medium', category: 'link', weight: 25, title: 'Link is a number, not a website name', label: 'Number link',
    explanation: 'The link points to a raw internet (IP) address. Real companies almost never send links like this.',
  },
  'link-shortener': {
    severity: 'medium', category: 'link', weight: 20, title: 'Short link hides where it goes', label: 'Short link',
    explanation: 'This is a link shortener. Scamr never opens links, so it cannot see where this one leads. The real destination is hidden from you too.',
  },
  'link-risky-tld': {
    severity: 'low', category: 'link', weight: 15, title: 'Website ending often used by scams', label: 'Risky ending',
    explanation: 'This domain ending (such as .top or .xyz) is cheap and often used for scam sites. Honest sites use it too, so it is only a weak signal.',
  },
  'link-official': {
    severity: 'info', category: 'link', weight: 0, title: 'Link goes to an official website', label: 'Official link',
    explanation: 'The link goes to an official website of a well-known brand in Scamr\'s list. Scamr did not open it. Going to the site yourself is still safest.',
  },

  // F. Text tricks
  'obfuscated-brand': {
    severity: 'high', category: 'trick', weight: 35, title: 'Deliberate misspellings to dodge filters', label: 'Misspelling',
    explanation: 'Words like "P@yPal", "Amaz0n" or "acc0unt" swap letters for symbols or numbers so spam filters miss them. Real companies spell their own names correctly.',
  },
  homoglyph: {
    severity: 'high', category: 'trick', weight: 40, title: 'Look-alike letters from other alphabets', label: 'Look-alike letters',
    explanation: 'Some words mix in letters from other alphabets (such as Cyrillic "а") that look like English ones. This hides words from filters and fakes brand names.',
  },
  'invisible-chars': {
    severity: 'medium', category: 'trick', weight: 25, title: 'Hidden invisible characters', label: 'Invisible chars',
    explanation: 'The message contains invisible characters inside words. They are used to sneak words like a brand name or "verify" past spam filters.',
  },
  shouting: {
    severity: 'low', category: 'trick', weight: 5, title: 'Lots of capital letters', label: 'Capitals',
    explanation: 'Writing in capitals is a pressure tactic that real organisations rarely use.',
  },

  // Information (no points)
  'claims-brand': {
    severity: 'info', category: 'info', weight: 0, title: 'Names a company or organisation', label: 'Names brand',
    explanation: 'The message names a well-known company or organisation. That does not mean it came from them: contact them through their official app or website to check.',
  },
  'safety-advice': {
    severity: 'info', category: 'info', weight: 0, title: 'Contains standard safety advice', label: 'Safety advice',
    explanation: 'The message warns you not to share codes or PINs. Genuine messages often say this, so Scamr did not count those words as a request. Scammers copy it too, so the other findings still matter.',
  },
  'no-signals': {
    severity: 'info', category: 'info', weight: 0, title: 'No common scam signs found', label: 'None',
    explanation: 'Scamr found none of the scam patterns it knows about. That is not a guarantee: new scams can look normal.',
  },
};

export const FINDING_IDS = Object.keys(FINDINGS) as FindingId[];

/** Any critical finding lifts the score to at least this and forces "Likely scam". */
export const CRITICAL_FLOOR = 90;
/** Verdict thresholds: score < CAREFUL_AT is "Looks OK", >= SCAM_AT is "Likely scam". */
export const CAREFUL_AT = 25;
export const SCAM_AT = 60;
/** Longest message Scamr will check (characters). */
export const MAX_INPUT = 20_000;

export const DISCLAIMER =
  'Scamr uses built-in rules (a heuristic) and never opens links or calls numbers. "Looks OK" is not a guarantee. If in doubt, contact the organisation through its official app or website.';
