import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/core/analyze';
import { CHANNEL_URLS, CHANNELS, defang, REGION_NAMES, reportSummary } from '../../src/core/report-channels';

const OFFICIAL_HOSTS = [
  'www.ncsc.gov.uk', 'www.reportfraud.police.uk', 'reportfraud.ftc.gov', 'www.ic3.gov',
  'antifraudcentre-centreantifraude.ca', 'www.scamwatch.gov.au', 'www.cyber.gov.au',
  'cybercrime.gov.in', 'sancharsaathi.gov.in', 'www.europol.europa.eu',
];

describe('reporting channels', () => {
  it('every region has channels and a name', () => {
    for (const region of Object.keys(REGION_NAMES) as Array<keyof typeof CHANNELS>) expect(CHANNELS[region].length).toBeGreaterThan(0);
  });
  it('every link is https on an official host', () => {
    for (const u of CHANNEL_URLS) {
      const url = new URL(u);
      expect(url.protocol, u).toBe('https:');
      expect(OFFICIAL_HOSTS, u).toContain(url.hostname);
    }
  });
  it('has the key numbers', () => {
    const values = Object.values(CHANNELS).flat().map((c) => c.value);
    for (const v of ['7726', 'report@phishing.gov.uk', '0300 123 2040', '1-888-495-8501', '1930', '1300 292 371']) expect(values).toContain(v);
  });
});

describe('report summary', () => {
  const text = 'Royal Mail: your parcel is on hold, pay the £1.45 fee at https://royalmail-redelivery.top/pay or call 07700 900123';
  const summary = reportSummary(analyze(text, { region: 'UK' }), 'UK', new Date('2027-01-01T10:00:00Z'));
  it('names the scam, the brand and the signs', () => {
    expect(summary).toContain('checked with Scamr on 2027-01-01');
    expect(summary).toContain('Likely scam');
    expect(summary).toContain('parcel delivery fee scam');
    expect(summary).toContain('Pretends to be: Royal Mail');
    expect(summary).toContain('Warning signs:');
  });
  it('defangs every link, including inside the message text', () => {
    expect(summary).toContain('hxxps://royalmail-redelivery[.]top/pay');
    expect(summary).not.toMatch(/https?:\/\//);
    expect(summary).not.toContain('redelivery.top');
  });
  it('defang', () => expect(defang('see http://a.b/c')).toBe('see hxxp://a[.]b/c'));
});
