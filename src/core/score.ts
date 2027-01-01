import { CAREFUL_AT, CRITICAL_FLOOR, SCAM_AT } from './findings';
import type { Finding, Verdict } from './types';

export interface ScoreResult {
  score: number;
  verdict: Verdict;
  critical: boolean;
}

/**
 * 0–100 score: each distinct finding ID adds its weight once (its highest
 * instance), capped at 100. Any critical finding lifts the score to at least
 * CRITICAL_FLOOR and forces "Likely scam".
 */
export function scoreFindings(findings: readonly Finding[]): ScoreResult {
  const best = new Map<string, number>();
  for (const f of findings) best.set(f.id, Math.max(best.get(f.id) ?? 0, f.weight));
  let score = Math.min(100, [...best.values()].reduce((a, b) => a + b, 0));
  const critical = findings.some((f) => f.severity === 'critical');
  if (critical) score = Math.max(score, CRITICAL_FLOOR);
  return { score, verdict: verdictFor(score, critical), critical };
}

export function verdictFor(score: number, critical = false): Verdict {
  if (critical || score >= SCAM_AT) return 'Likely scam';
  if (score >= CAREFUL_AT) return 'Be careful';
  return 'Looks OK';
}
