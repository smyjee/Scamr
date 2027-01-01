import type { Verdict } from '../../src/core/types';
import { STEP_MAX, STEPS_MAX, SUMMARY_MAX } from './prompt';

export interface Explanation {
  summary: string;
  steps: string[];
}

const URL_LIKE = /\b(?:[a-z][a-z0-9+.-]{0,30}:\/\/|www\.)\S{0,2048}|\b(?:javascript|data|vbscript|mailto|tel|sms|whatsapp):\S{0,2048}/gi;
const DOMAIN_LIKE = /\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.){1,10}[a-z]{2,24}\b(?:\/\S{0,2048})?/gi;
const EMAIL_LIKE = /\b[\w.+-]{1,64}@[\w-]{1,63}(?:\.[\w-]{1,63}){1,8}\b/g;
// Phone, account and card numbers, and codes: 4 or more digits, possibly grouped.
const NUMBER_LIKE = /(?<![\p{Sc}\d.,])\+?\d(?:[ ().-]{0,2}\d){3,40}/gu;

// Phrases that would contradict a "Be careful" or "Likely scam" verdict.
const SAYS_SAFE = /\b(?:(?:is|looks|seems|appears|sounds)(?: to be)? (?:safe|legitimate|legit|genuine|real|authentic|trustworthy|harmless|fine)|(?:not|isn't|is not|no) (?:a |likely a )?scam|nothing to worry|no need to worry|safe to (?:click|open|pay|reply|call|respond|trust))\b/i;
// Phrases that would contradict a "Looks OK" verdict.
const SAYS_SCAM = /\b(?:is|this is|it's) (?:definitely|certainly|clearly|obviously|almost certainly|likely|probably)? ?an? (?:scam|fraud|phishing)/i;

function truncate(s: string, max: number): string {
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${space > max * 0.6 ? cut.slice(0, space) : cut}\u2026`;
}

/** Strip markup, links, domains, email addresses and numbers from model output. */
export function sanitizeText(input: string, max: number): string {
  const s = input
    .normalize('NFC')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '')
    .replace(/<[^>]{0,500}>/g, '')
    .replace(/[<>]/g, '')
    .replace(/!?\[([^\]]{0,500})\]\([^)]{0,2048}\)/g, '$1')
    .replace(/[`*_#]+/g, '')
    .replace(EMAIL_LIKE, '[address removed]')
    .replace(URL_LIKE, '[link removed]')
    .replace(DOMAIN_LIKE, '[link removed]')
    .replace(NUMBER_LIKE, '[number removed]')
    .replace(/\s+/g, ' ')
    .trim();
  return truncate(s, max);
}

/** True if the text contradicts the checker's verdict. */
export function contradictsVerdict(text: string, verdict: Verdict): boolean {
  return verdict === 'Looks OK' ? SAYS_SCAM.test(text) : SAYS_SAFE.test(text);
}

/**
 * Validate the model's JSON and sanitise every string. Returns null if it is not
 * usable, including when it contradicts the verdict: the AI never changes it.
 */
export function validateExplanation(raw: unknown, verdict: Verdict): Explanation | null {
  let value = raw;
  if (typeof value === 'string') {
    const start = value.indexOf('{');
    const end = value.lastIndexOf('}');
    if (start < 0 || end <= start) return null;
    try {
      value = JSON.parse(value.slice(start, end + 1));
    } catch {
      return null;
    }
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const obj = value as Record<string, unknown>;
  if (typeof obj.summary !== 'string' || !Array.isArray(obj.steps)) return null;
  const summary = sanitizeText(obj.summary, SUMMARY_MAX);
  if (summary.length < 10) return null;
  const steps = obj.steps
    .filter((s): s is string => typeof s === 'string')
    .map((s) => sanitizeText(s, STEP_MAX))
    .filter((s) => s.length >= 3)
    .slice(0, STEPS_MAX);
  if ([summary, ...steps].some((t) => contradictsVerdict(t, verdict))) return null;
  return { summary, steps };
}
