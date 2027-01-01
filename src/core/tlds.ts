// Soft signals: cheap/abused endings and scam "bait" words.
export const RISKY_TLDS: ReadonlySet<string> = new Set([
  'zip', 'mov', 'top', 'xyz', 'click', 'icu', 'tk', 'ml', 'ga', 'cf', 'gq', 'buzz', 'rest', 'cam', 'monster', 'cyou',
  'sbs', 'cfd', 'lol', 'quest', 'bond', 'gdn', 'work', 'fit', 'loan', 'men', 'date', 'racing', 'win', 'review',
  'download', 'kim', 'party', 'science', 'country', 'stream', 'link', 'live', 'online', 'site', 'website', 'support',
  'help', 'info', 'shop', 'store', 'vip', 'pw', 'cc', 'su', 'ws', 'beauty', 'hair', 'skin', 'makeup',
  'autos', 'boats', 'homes', 'motorcycles', 'yachts', 'mom', 'bar', 'pics', 'lat', 'locker', 'ink', 'one', 'today',
]);

/** Endings that look like file names (".zip", ".mov") get a specific explanation. */
export const FILELIKE_TLDS: ReadonlySet<string> = new Set(['zip', 'mov']);

export const BAIT_WORDS: readonly string[] = [
  'login', 'logon', 'signin', 'verify', 'verification', 'secure', 'security', 'account', 'update', 'wallet', 'refund',
  'delivery', 'redelivery', 'password', 'passcode', 'confirm', 'unlock', 'suspend', 'suspended', 'locked', 'billing',
  'invoice', 'payment', 'banking', 'support', 'reset', 'recover', 'recovery', 'claim', 'prize', 'bonus', 'reward',
  'gift', 'parcel', 'package', 'customs', 'tracking', 'webscr', 'auth', 'kyc', 'seed', 'airdrop', 'unpaid', 'overdue',
  'penalty', 'toll', 'reschedule', 'validate', 'expired', 'urgent', 'alert', 'free',
];

/** Distinct bait words in the host/path. Short words must match a whole token. */
export function findBaitWords(text: string): string[] {
  const tokens = text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const hits = new Set<string>();
  for (const word of BAIT_WORDS) {
    if (word.length <= 5 ? tokens.includes(word) : tokens.some((t) => t.includes(word))) hits.add(word);
  }
  // Collapse overlaps such as "delivery" inside "redelivery".
  return [...hits].filter((w) => ![...hits].some((o) => o !== w && o.includes(w)));
}
