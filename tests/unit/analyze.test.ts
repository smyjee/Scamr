import { describe, expect, it } from 'vitest';
import { analyze, InputTooLongError } from '../../src/core/analyze';
import { MAX_INPUT } from '../../src/core/findings';
import { PLAYBOOKS_INFO } from '../../src/core/playbook-info';
import type { PlaybookId } from '../../src/core/types';
import { BENIGN, SCAMS, type Case } from './cases';

const run = (c: Case) => analyze(c.text, { region: c.region });
const ids = (c: Case) => run(c).findings.map((f) => f.id);

describe('scam examples', () => {
  it.each(SCAMS.map((c) => [c.name, c] as const))('%s is flagged', (_name, c) => {
    const r = run(c);
    expect(r.verdict, r.findings.map((f) => f.id).join(', ')).not.toBe('Looks OK');
    if (c.verdict) expect(r.verdict).toBe(c.verdict);
    if (c.playbook) expect(r.playbook?.id).toBe(c.playbook);
    for (const id of c.has ?? []) expect(ids(c)).toContain(id);
    for (const id of c.not ?? []) expect(ids(c)).not.toContain(id);
  });
});

describe('benign examples', () => {
  it.each(BENIGN.map((c) => [c.name, c] as const))('%s is not flagged as a scam', (_name, c) => {
    const r = run(c);
    expect(r.verdict, r.findings.map((f) => `${f.id}:${f.weight}`).join(', ')).not.toBe('Likely scam');
    if (c.verdict) expect(r.verdict).toBe(c.verdict);
    for (const id of c.has ?? []) expect(ids(c)).toContain(id);
    for (const id of c.not ?? []) expect(ids(c)).not.toContain(id);
  });
});

describe('detection-rate metrics (docs/PRD.md#success-metrics)', () => {
  it('has a large enough table across all regions', () => {
    expect(SCAMS.length).toBeGreaterThanOrEqual(60);
    expect(BENIGN.length).toBeGreaterThanOrEqual(30);
    for (const region of ['US', 'UK', 'CA', 'IN', 'AU'] as const) {
      expect(SCAMS.filter((c) => c.region === region).length, region).toBeGreaterThanOrEqual(5);
      expect(BENIGN.filter((c) => c.region === region).length, region).toBeGreaterThanOrEqual(4);
    }
  });
  it('100% of scams are not "Looks OK" and 0% of benign messages are "Likely scam"', () => {
    const scamVerdicts = SCAMS.map((c) => run(c).verdict);
    const benignVerdicts = BENIGN.map((c) => run(c).verdict);
    const detected = scamVerdicts.filter((v) => v !== 'Looks OK').length;
    const likely = scamVerdicts.filter((v) => v === 'Likely scam').length;
    const falsePositives = benignVerdicts.filter((v) => v === 'Likely scam').length;
    const careful = benignVerdicts.filter((v) => v === 'Be careful').length;
    const pct = (a: number, b: number) => `${((100 * a) / b).toFixed(1)}%`;
    process.stdout.write(
      `\n  Scamr metrics: detection ${detected}/${SCAMS.length} (${pct(detected, SCAMS.length)}) not "Looks OK", ` +
        `${likely}/${SCAMS.length} (${pct(likely, SCAMS.length)}) "Likely scam"; ` +
        `false positives ${falsePositives}/${BENIGN.length} (${pct(falsePositives, BENIGN.length)}) "Likely scam", ` +
        `${careful}/${BENIGN.length} (${pct(careful, BENIGN.length)}) "Be careful"\n`,
    );
    expect(detected).toBe(SCAMS.length);
    expect(falsePositives).toBe(0);
  }, 30_000);
  it('every playbook is covered by at least two scam examples', () => {
    for (const id of Object.keys(PLAYBOOKS_INFO) as PlaybookId[]) {
      expect(SCAMS.filter((c) => c.playbook === id).length, id).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('report shape', () => {
  it('names the playbook and the impersonated brand in the summary', () => {
    const r = analyze(SCAMS[0]!.text);
    const text = r.summary.map((p) => (typeof p === 'string' ? p : p.strong)).join('');
    expect(text).toBe('This looks like a parcel delivery fee scam pretending to be Royal Mail.');
    expect(r.summary).toContainEqual({ strong: 'Royal Mail' });
  });
  it('always carries the heuristic disclaimer', () => {
    expect(analyze('Hello').disclaimer).toMatch(/not a guarantee/);
  });
  it('reports "no-signals" for an ordinary message', () => {
    const r = analyze('See you at the cinema at 7.');
    expect(r.findings.map((f) => f.id)).toEqual(['no-signals']);
    expect(r.verdict).toBe('Looks OK');
  });
  it('only the primary playbook scores; others are named', () => {
    const r = analyze('USPS: your parcel is on hold, pay the $1.99 fee at usps-fee.top. Also you won the lottery, claim your prize at usps-fee.top');
    expect(r.findings.filter((f) => f.category === 'playbook')).toHaveLength(1);
    expect(r.alsoResembles.length).toBeGreaterThan(0);
  });
  it('refuses messages over the length cap with a clear error', () => {
    expect(() => analyze('a'.repeat(MAX_INPUT + 1))).toThrow(InputTooLongError);
    expect(() => analyze('a'.repeat(MAX_INPUT))).not.toThrow();
  });
});

describe('false-positive guards', () => {
  it('advice not to share a code is not a request for one', () => {
    const r = analyze('Your code is 552211. Never share it. We will never call you to ask for it.');
    expect(r.findings.map((f) => f.id)).not.toContain('share-code');
    expect(r.findings.map((f) => f.id)).toContain('safety-advice');
  });
  it('"don\'t tell anyone your PIN" is advice, not secrecy', () => {
    expect(analyze("Don't tell anyone your PIN.").findings.map((f) => f.id)).not.toContain('secrecy');
  });
  it('a plain delivery notice is not a parcel scam', () => {
    expect(analyze('Royal Mail: your parcel will be delivered today.').playbook).toBeNull();
  });
  it('"not urgent" is not urgency', () => {
    expect(analyze("It's not urgent, reply whenever.").findings.map((f) => f.id)).not.toContain('urgency');
  });
  it('words inside links do not count as message cues', () => {
    const r = analyze('See https://example.com/urgent-delivery-fee');
    expect(r.findings.map((f) => f.id)).not.toContain('urgency');
  });
});
