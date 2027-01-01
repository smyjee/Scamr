import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CAREFUL_AT, CRITICAL_FLOOR, FINDINGS, SCAM_AT } from '../../src/core/findings';
import { scoreFindings, verdictFor } from '../../src/core/score';
import type { Finding, FindingId } from '../../src/core/types';

const f = (id: FindingId, weight = FINDINGS[id].weight): Finding => ({
  id, severity: FINDINGS[id].severity, category: FINDINGS[id].category, weight, title: '', detail: '', technical: '', spans: [],
});

describe('scoring', () => {
  it('sums distinct findings', () => expect(scoreFindings([f('urgency'), f('threat')]).score).toBe(35));
  it('counts each ID once (highest instance)', () => expect(scoreFindings([f('urgency'), f('urgency')]).score).toBe(15));
  it('caps at 100', () => expect(scoreFindings([f('share-code'), f('remote-access'), f('gift-card')]).score).toBe(100));
  it('critical forces "Likely scam" and a floor', () => {
    const r = scoreFindings([f('link-dangerous-scheme', 0)]);
    expect(r.verdict).toBe('Likely scam');
    expect(r.score).toBe(CRITICAL_FLOOR);
  });
  it('thresholds', () => {
    expect(verdictFor(CAREFUL_AT - 1)).toBe('Looks OK');
    expect(verdictFor(CAREFUL_AT)).toBe('Be careful');
    expect(verdictFor(SCAM_AT - 1)).toBe('Be careful');
    expect(verdictFor(SCAM_AT)).toBe('Likely scam');
    expect(verdictFor(0, true)).toBe('Likely scam');
  });
  it('info findings add nothing', () => {
    expect(scoreFindings([f('claims-brand'), f('safety-advice'), f('link-official'), f('no-signals')]).score).toBe(0);
  });
  it('a single low tactic stays "Looks OK"', () => {
    for (const id of ['urgency', 'authority', 'emotional', 'payment-app', 'reply-bait', 'intl-number', 'shouting'] as FindingId[]) {
      expect(scoreFindings([f(id)]).verdict, id).toBe('Looks OK');
    }
  });
});

describe('docs/PRD.md scoring rubric', () => {
  const prd = readFileSync(new URL('../../docs/PRD.md', import.meta.url), 'utf8');
  it('documents every finding with its exact weight and severity', () => {
    for (const [id, def] of Object.entries(FINDINGS)) {
      const row = new RegExp(`\\|\\s*\`${id}\`\\s*\\|\\s*${def.severity}\\s*\\|\\s*${def.weight}\\s*\\|`);
      expect(prd, `PRD row for ${id}`).toMatch(row);
    }
  });
  it('documents the thresholds', () => {
    expect(prd).toContain(`0–${CAREFUL_AT - 1} **Looks OK**`);
    expect(prd).toContain(`${CAREFUL_AT}–${SCAM_AT - 1} **Be careful**`);
    expect(prd).toContain(`${SCAM_AT}–100 **Likely scam**`);
    expect(prd).toContain(`at least ${CRITICAL_FLOOR}`);
  });
});
