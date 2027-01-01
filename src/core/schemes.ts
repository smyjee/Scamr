export const WEB_SCHEMES: ReadonlySet<string> = new Set(['http', 'https']);
export const CRITICAL_SCHEMES: ReadonlySet<string> = new Set(['javascript', 'data', 'vbscript', 'file', 'blob']);

const CRITICAL_TEXT: Record<string, string> = {
  javascript: 'A javascript: link runs code inside the page you are on. It can steal what you type or take over your session.',
  data: 'A data: link carries a whole hidden page or file inside the link itself, often a fake login page that never touches a real website.',
  vbscript: 'A vbscript: link runs Windows script code. There is no legitimate reason to send one.',
  file: 'A file: link opens files on your own computer or a network share. Attackers use it to leak your Windows login.',
  blob: 'A blob: link points to content generated inside another page. On its own it can hide a fake page.',
};

const OTHER_TEXT: Record<string, string> = {
  mailto: 'start a new email',
  tel: 'start a phone call',
  sms: 'open a text message',
  smsto: 'open a text message',
  mms: 'open a picture message',
  facetime: 'start a FaceTime call',
  'facetime-audio': 'start a FaceTime audio call',
  intent: 'launch an Android app (intent links can open any installed app with preset data)',
  market: 'open the Google Play Store',
  'itms-services': 'install an iPhone app from outside the App Store, which is very risky',
  'itms-apps': 'open the Apple App Store',
  ftp: 'download files over the old, unencrypted FTP protocol',
  ws: 'open a raw network connection',
  wss: 'open a raw network connection',
  magnet: 'start a BitTorrent download',
  tg: 'open Telegram',
  whatsapp: 'open WhatsApp',
  skype: 'start a Skype call',
  zoommtg: 'join a Zoom meeting',
  msteams: 'open Microsoft Teams',
  geo: 'open a map location',
  otpauth: 'add a two-factor login code to an authenticator app',
  bitcoin: 'send a Bitcoin payment',
  ethereum: 'send an Ethereum payment',
  litecoin: 'send a Litecoin payment',
  about: 'open an internal browser page',
  chrome: 'open an internal browser page',
  'ms-settings': 'open Windows settings',
  'search-ms': 'open a Windows search, which attackers use to show malicious files',
  'ms-msdt': 'open a Windows troubleshooting tool, a known attack route',
};

/** Schemes we recognise without "//", used to decide whether "x:" is a scheme or a host. */
export const KNOWN_SCHEMES: ReadonlySet<string> = new Set([...CRITICAL_SCHEMES, ...Object.keys(OTHER_TEXT), 'http', 'https']);

export function criticalSchemeText(scheme: string): string {
  return CRITICAL_TEXT[scheme] ?? 'This link type can run code or open hidden content.';
}

export function otherSchemeAction(scheme: string): string {
  return OTHER_TEXT[scheme] ?? `ask your device to open whatever app handles "${scheme}:" links`;
}
