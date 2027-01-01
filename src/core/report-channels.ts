import type { Report } from './analyze';
import type { Region } from './region';

// Official places to report a scam, by region. Static data: every URL here is
// an official government or police page, and these are the only external
// links Scamr ever renders (through src/ui/links.ts's allowlist).
//
// Verified 2027-01-01 against the official pages or official announcements:
//  UK  7726: ncsc.gov.uk/collection/phishing-scams/report-scam-text-message
//      report@phishing.gov.uk: ncsc.gov.uk/collection/phishing-scams/report-scam-email
//      Report Fraud (replaced Action Fraud on 4 Dec 2025, England, Wales and
//      Northern Ireland): reportfraud.police.uk and 0300 123 2040, confirmed through
//      gov.uk, City of London Police and NCSC pages (the site itself refused automated reads)
//      Scotland: Police Scotland on 101, per NCSC
//  US  reportfraud.ftc.gov and 7726 (consumer.ftc.gov); ic3.gov (FBI)
//  CA  Canadian Anti-Fraud Centre report page and 1-888-495-8501; 7726 per getcybersafe.gc.ca
//  AU  scamwatch.gov.au/report-a-scam; cyber.gov.au/report-and-recover/report; 1300 CYBER1
//      (1300 292 371), confirmed through official search results (pages refused automated reads)
//  IN  1930 and cybercrime.gov.in; Chakshu at sancharsaathi.gov.in/sfc/ (for suspected
//      fraud calls and messages, not for reporting money lost), per Sanchar Saathi
//  EU  Europol's list of national reporting sites: the URL resolves, but the page is
//      rendered by script, so its contents could not be checked automatically.

export interface Channel {
  /** What the channel is for, in plain words. */
  when: string;
  name: string;
  /** An official https URL, rendered as a link. */
  url?: string;
  /** A number or address to copy (never rendered as a link). */
  value?: string;
  note?: string;
}

export const REGION_NAMES: Record<Region, string> = {
  UK: 'United Kingdom',
  US: 'United States',
  CA: 'Canada',
  AU: 'Australia',
  IN: 'India',
  EU: 'Elsewhere / EU',
};

export const CHANNELS: Record<Region, readonly Channel[]> = {
  UK: [
    { when: 'A scam text', name: 'Forward it to 7726 (free)', value: '7726', url: 'https://www.ncsc.gov.uk/collection/phishing-scams/report-scam-text-message', note: 'Your network is told about the sender so it can be blocked.' },
    { when: 'A scam email', name: 'Forward it to the NCSC', value: 'report@phishing.gov.uk', url: 'https://www.ncsc.gov.uk/collection/phishing-scams/report-scam-email' },
    { when: 'You lost money or shared details (England, Wales, Northern Ireland)', name: 'Report Fraud', url: 'https://www.reportfraud.police.uk/', value: '0300 123 2040', note: 'Report Fraud replaced Action Fraud in December 2025.' },
    { when: 'You lost money or shared details (Scotland)', name: 'Police Scotland', value: '101' },
  ],
  US: [
    { when: 'Any scam message or call', name: 'Federal Trade Commission', url: 'https://reportfraud.ftc.gov/' },
    { when: 'A scam text', name: 'Forward it to 7726 (SPAM)', value: '7726', note: 'Your carrier uses it to block the sender.' },
    { when: 'You lost money online', name: 'FBI Internet Crime Complaint Center (IC3)', url: 'https://www.ic3.gov/', note: 'IC3 never contacts victims asking for fees. Anyone who does is another scammer.' },
  ],
  CA: [
    { when: 'Any scam or fraud', name: 'Canadian Anti-Fraud Centre', url: 'https://antifraudcentre-centreantifraude.ca/report-signalez-eng.htm', value: '1-888-495-8501' },
    { when: 'A scam text', name: 'Forward it to 7726 (SPAM)', value: '7726' },
    { when: 'You lost money', name: 'Your local police', note: 'Report it to them as well as to the Anti-Fraud Centre.' },
  ],
  AU: [
    { when: 'Any scam message or call', name: 'Scamwatch', url: 'https://www.scamwatch.gov.au/report-a-scam' },
    { when: 'You lost money or your identity was stolen online', name: 'ReportCyber', url: 'https://www.cyber.gov.au/report-and-recover/report' },
    { when: 'Cyber security help', name: 'Australian Cyber Security Hotline, 1300 CYBER1', value: '1300 292 371' },
  ],
  IN: [
    { when: 'You lost money (call as soon as possible)', name: 'National Cyber Crime Helpline', value: '1930', note: 'Calling quickly gives the best chance of the payment being stopped.' },
    { when: 'Any cyber fraud', name: 'National Cyber Crime Reporting Portal', url: 'https://cybercrime.gov.in/' },
    { when: 'A suspected fraud call, SMS or WhatsApp message (no money lost)', name: 'Chakshu on Sanchar Saathi', url: 'https://sancharsaathi.gov.in/sfc/' },
  ],
  EU: [
    { when: 'You lost money or shared details', name: 'Your bank, then your local police', note: 'Call your bank on the number on your card first, then report it to the police where you live.' },
    { when: 'Finding your country\'s reporting site', name: 'Europol: report cybercrime online', url: 'https://www.europol.europa.eu/report-a-crime/report-cybercrime-online' },
  ],
};

/** Every URL in the table: the only external links Scamr may render. */
export const CHANNEL_URLS: readonly string[] = Object.values(CHANNELS).flatMap((list) => list.flatMap((c) => (c.url ? [c.url] : [])));

/** Make a link safe to paste into a form or email: it won't turn into a clickable link. */
export function defang(text: string): string {
  return text.replace(/\bhttp(s?):\/\//gi, 'hxxp$1://').replace(/\./g, '[.]');
}

/** A plain-text summary to paste into a report form. Built on the device; nothing is sent. */
export function reportSummary(r: Report, region: Region, now = new Date()): string {
  const lines: string[] = [];
  lines.push(`Suspected scam message, checked with Scamr on ${now.toISOString().slice(0, 10)}`);
  lines.push(`Scamr's assessment: ${r.verdict} (score ${r.score}/100)`);
  if (r.playbook) lines.push(`Type of scam: ${r.playbook.info.name}`);
  if (r.brand) lines.push(`Pretends to be: ${r.brand.name}`);
  const signs = r.findings.filter((f) => f.weight > 0 || f.severity === 'critical');
  if (signs.length) {
    lines.push('', 'Warning signs:');
    for (const f of signs) lines.push(`- ${f.title}`);
  }
  if (r.links.length) {
    lines.push('', 'Links in the message (made safe, not opened):');
    for (const l of r.links) lines.push(`- ${defang(l.raw)}`);
  }
  const contacts = [...r.phones.map((p) => (p.countryCode ? `+${p.digits}` : p.digits)), ...r.emails.map((e) => e.address), ...r.wallets.map((w) => w.value)];
  if (contacts.length) {
    lines.push('', 'Numbers, addresses and wallets in the message:');
    for (const c of contacts) lines.push(`- ${defang(c)}`);
  }
  lines.push('', 'Message text (links made safe):', defang(r.text));
  lines.push('', `Region: ${REGION_NAMES[region]}. Scamr is a heuristic; this is not a confirmed finding.`);
  return lines.join('\n');
}
