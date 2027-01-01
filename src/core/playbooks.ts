import type { BrandKind } from './brands';
import type { CueName } from './cues';
import type { PlaybookId } from './types';

/**
 * A playbook matches when every group of one of its rules is satisfied. Each
 * group is a list of alternatives: cue names from cues.ts, or derived signals:
 *   brand:<kind>  the message names a brand of that kind (e.g. brand:courier)
 *   riskyLink     a link that is not an official brand website
 *   phone         a phone number
 *   wallet        a crypto wallet address
 *   shareCodeLive a request for a code that is not negated ("never share…")
 *   freemail      a free email address
 *
 * Requiring two or three groups is what keeps ordinary messages out: a delivery
 * notice without a payment request, or "Hi Mum" without a money request, does
 * not match.
 */
export type Signal = CueName | `brand:${BrandKind}` | 'riskyLink' | 'phone' | 'wallet' | 'shareCodeLive' | 'freemail';

export interface PlaybookRule {
  id: PlaybookId;
  rules: ReadonlyArray<ReadonlyArray<readonly Signal[]>>;
  /** Extra cues that strengthen the match (used to pick the primary playbook) and are highlighted. */
  boost?: readonly Signal[];
  /** The playbook does not apply when any of these is present. */
  unless?: readonly Signal[];
}

export const PLAYBOOK_RULES: readonly PlaybookRule[] = [
  {
    id: 'otp-theft',
    // A code read out during a remote-access session is the tech support script, and a
    // seed-phrase request is the crypto script, not this one.
    unless: ['remoteAccess', 'cryptoScam'],
    rules: [[['shareCodeLive'], ['codeAsk', 'brand:bank', 'brand:social', 'brand:payment', 'authority', 'fraudTeam', 'urgency', 'familyGreeting', 'newNumber', 'bankWords', 'accountLocked', 'riskyLink', 'moveApp', 'crypto']]],
  },
  {
    id: 'safe-account',
    rules: [[['safeMove'], ['fraudTeam', 'bankWords', 'brand:bank', 'authority', 'urgency', 'secrecy', 'brand:payment']]],
    boost: ['fraudTeam', 'secrecy'],
  },
  {
    id: 'sextortion',
    rules: [[['sextortion'], ['exposeThreat', 'wallet', 'cryptoPay']]],
    boost: ['crypto', 'urgency', 'threat'],
  },
  {
    id: 'hi-mum',
    rules: [[['newNumber'], ['moneyRequest', 'bankDetails', 'pay', 'money', 'paymentApp']]],
    boost: ['familyGreeting', 'moveApp', 'urgency'],
  },
  {
    id: 'job-task',
    rules: [
      [['job'], ['earn', 'jobScamAsk', 'moveApp', 'tooGood', 'cryptoPay']],
      [['earn'], ['jobScamAsk', 'moveApp', 'cryptoPay']],
    ],
    boost: ['earn', 'jobScamAsk', 'moveApp'],
  },
  {
    id: 'tech-support',
    rules: [
      [['techSupport'], ['callNow', 'phone', 'remoteAccess', 'money', 'giftCard', 'riskyLink', 'supportWords']],
      [['remoteAccess'], ['techSupport', 'supportWords', 'bankWords', 'brand:tech', 'brand:bank', 'money', 'fraudTeam']],
    ],
    boost: ['remoteAccess', 'supportWords'],
  },
  {
    id: 'prize',
    rules: [[['prize'], ['fee', 'releaseWords', 'claimAction', 'personalDetails', 'bankDetails', 'giftCard', 'riskyLink', 'callNow', 'phone', 'freemail']]],
    boost: ['congrats', 'tooGood', 'fee'],
  },
  {
    id: 'crypto',
    rules: [[['cryptoScam'], ['crypto', 'cryptoPay', 'wallet', 'money', 'riskyLink', 'fee', 'urgency', 'claimAction', 'shareCodeLive']]],
    boost: ['wallet', 'cryptoPay'],
  },
  {
    id: 'romance-investment',
    rules: [
      [['investment'], ['tooGood', 'crypto', 'cryptoPay', 'money', 'moveApp', 'earn', 'wallet']],
      [['romance'], ['investment', 'cryptoPay', 'giftCard', 'moneyRequest', 'bankDetails', 'crypto']],
    ],
    boost: ['romance', 'moveApp', 'tooGood'],
  },
  {
    id: 'marketplace',
    rules: [
      [['marketplace'], ['marketplaceAsk']],
      [['marketplaceAsk'], ['paymentApp', 'riskyLink', 'money']],
    ],
    boost: ['paymentApp', 'riskyLink'],
  },
  {
    id: 'parcel-fee',
    rules: [
      [['delivery', 'brand:courier'], ['fee', 'releaseWords', 'money', 'pay'], ['deliveryProblem', 'riskyLink', 'urgency']],
      [['delivery', 'brand:courier'], ['deliveryProblem'], ['riskyLink']],
    ],
    boost: ['brand:courier', 'deliveryProblem', 'fee'],
  },
  {
    id: 'toll-fine',
    rules: [[['toll', 'brand:toll'], ['pay', 'fee', 'money'], ['riskyLink', 'threat', 'urgency', 'overdueBill']]],
    boost: ['threat', 'brand:toll'],
  },
  {
    id: 'tax',
    rules: [[['tax', 'brand:tax'], ['claimAction', 'riskyLink', 'threat', 'giftCard', 'cryptoPay', 'personalDetails', 'bankDetails', 'callNow']]],
    boost: ['brand:tax', 'threat', 'claimAction'],
  },
  {
    id: 'utility',
    rules: [
      [['utility', 'brand:utility', 'brand:telecom'], ['overdueBill', 'threat', 'urgency'], ['callNow', 'phone', 'pay', 'riskyLink', 'money']],
    ],
    boost: ['overdueBill', 'urgency'],
  },
  {
    id: 'rental',
    rules: [[['rental'], ['rentalRedFlag'], ['rentalPay', 'pay', 'paymentApp', 'money', 'bankDetails']]],
    boost: ['rentalRedFlag', 'rentalPay'],
  },
  {
    id: 'benefits',
    rules: [[['benefits'], ['riskyLink', 'personalDetails', 'fee', 'claimAction', 'callNow', 'urgency', 'bankDetails']]],
    boost: ['claimAction', 'personalDetails'],
  },
  {
    id: 'account-suspension',
    rules: [[['accountLocked'], ['riskyLink', 'urgency', 'threat', 'callNow', 'replyBait', 'freemail', 'personalDetails']]],
    boost: ['urgency', 'threat'],
  },
  {
    id: 'charity',
    rules: [[['charity'], ['giftCard', 'cryptoPay', 'wallet', 'bankDetails', 'paymentApp', 'charityAsk', 'riskyLink']]],
    boost: ['emotional', 'urgency', 'pay', 'money'],
  },
];

export interface PlaybookMatch {
  id: PlaybookId;
  /** Signals that satisfied the rule, plus any boosts present. */
  signals: Signal[];
  /** How many distinct signals support it (used to pick the primary playbook). */
  strength: number;
}

/** Evaluate every playbook against the set of signals present in the message. */
export function matchPlaybooks(present: (s: Signal) => boolean): PlaybookMatch[] {
  const out: PlaybookMatch[] = [];
  for (const p of PLAYBOOK_RULES) {
    if (p.unless?.some(present)) continue;
    for (const rule of p.rules) {
      const used: Signal[] = [];
      const ok = rule.every((group) => {
        const hit = group.filter(present);
        used.push(...hit);
        return hit.length > 0;
      });
      if (!ok) continue;
      const boosts = (p.boost ?? []).filter(present);
      const signals = [...new Set([...used, ...boosts])];
      out.push({ id: p.id, signals, strength: signals.length });
      break;
    }
  }
  return out;
}
