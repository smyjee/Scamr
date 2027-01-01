import { FINDINGS } from './findings';
import type { Category, Finding, FindingId, Span } from './types';

/**
 * Split the message into plain and highlighted segments. Where highlights
 * overlap, the higher-priority category wins (a link beats the words around it).
 * Offsets come from the engine and always sit on code-point boundaries, so a
 * segment never splits an emoji or an accented letter.
 */
export interface Segment {
  start: number;
  end: number;
  text: string;
  category: Category | null;
  /** Findings that cover this segment within its category. */
  findings: FindingId[];
  /** Short labels shown after the highlight, e.g. ["Urgency"]. */
  labels: string[];
}

export const CATEGORY_PRIORITY: readonly Category[] = ['link', 'payment', 'trick', 'tactic', 'contact', 'playbook'];

export const CATEGORY_NAMES: Readonly<Record<Exclude<Category, 'info'>, string>> = {
  link: 'Links',
  payment: 'Payment requests',
  trick: 'Text tricks',
  tactic: 'Pressure tactics',
  contact: 'Sender and contact details',
  playbook: 'Scam script words',
};

export function segments(text: string, findings: readonly Finding[]): Segment[] {
  const marks: Array<Span & { id: FindingId; category: Category }> = [];
  for (const f of findings) {
    if (f.category === 'info') continue;
    for (const s of f.spans) {
      const start = Math.max(0, Math.min(s.start, text.length));
      const end = Math.max(start, Math.min(s.end, text.length));
      if (end > start) marks.push({ start, end, id: f.id, category: f.category });
    }
  }
  const cuts = [...new Set([0, text.length, ...marks.flatMap((m) => [m.start, m.end])])].sort((a, b) => a - b);
  const out: Segment[] = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    const start = cuts[i]!;
    const end = cuts[i + 1]!;
    if (end <= start) continue;
    const covering = marks.filter((m) => m.start <= start && m.end >= end);
    const category = CATEGORY_PRIORITY.find((c) => covering.some((m) => m.category === c)) ?? null;
    const ids = [...new Set(covering.filter((m) => m.category === category).map((m) => m.id))];
    const prev = out[out.length - 1];
    if (prev && prev.category === category && sameIds(prev.findings, ids)) {
      prev.end = end;
      prev.text = text.slice(prev.start, end);
      continue;
    }
    out.push({ start, end, text: text.slice(start, end), category, findings: ids, labels: [...new Set(ids.map((id) => FINDINGS[id].label))] });
  }
  return out;
}

function sameIds(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((x) => b.includes(x));
}
