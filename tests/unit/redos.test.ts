/**
 * ReDoS safety: every pattern the engine runs on the (untrusted) message must be
 * linear-time. A static lint of each pattern (the same rules as Promptr) plus
 * timed adversarial inputs, for each pattern and for the whole engine.
 */
import { describe, expect, it } from 'vitest';
import { analyze, BRAND_CASED_PATTERN, BRAND_PATTERN } from '../../src/core/analyze';
import { CONTACT_PATTERNS } from '../../src/core/contacts';
import { CUES } from '../../src/core/cues';
import { MAX_INPUT } from '../../src/core/findings';
import { LINK_PATTERNS } from '../../src/core/links';
import { MASKS } from '../../src/core/mask';
import { NEGATION_PATTERN } from '../../src/core/patterns';
import { lintPattern } from '../../src/core/redos';
import { SPACED_WORD } from '../../src/core/tricks';

const patterns: Array<[string, RegExp]> = [
  ...Object.entries(CUES).map(([k, re]) => [`cue ${k}`, re] as [string, RegExp]),
  ...Object.entries(CONTACT_PATTERNS).map(([k, re]) => [`contact ${k}`, re] as [string, RegExp]),
  ...Object.entries(LINK_PATTERNS).map(([k, re]) => [`link ${k}`, re] as [string, RegExp]),
  ['brand names', BRAND_PATTERN],
  ['brand names (cased)', BRAND_CASED_PATTERN],
  ['negation', NEGATION_PATTERN],
  ['spaced word', SPACED_WORD],
  ...Object.entries(MASKS).map(([k, re]) => [`mask ${k}`, re] as [string, RegExp]),
];

describe('static pattern lint', () => {
  it('flags known-bad shapes', () => {
    expect(lintPattern('(a+)+')).not.toHaveLength(0);
    expect(lintPattern('(?:\\w{1,9}\\.){1,9}')).not.toHaveLength(0);
    expect(lintPattern('a.*b')).not.toHaveLength(0);
    expect(lintPattern('x{3,}')).not.toHaveLength(0);
    expect(lintPattern('(?:,\\d\\d\\d){0,4}')).toHaveLength(0);
  });
  it.each(patterns)('%s has only bounded, non-nested quantifiers', (_id, re) => {
    expect(lintPattern(re.source)).toEqual([]);
  });
});

function adversarial(n: number): Array<[string, string]> {
  const runs = ['a', 'A', '0', '1', ' ', '.', '-', '@', '£', '$', '/', ':', '\n', 'é', '😀'].map((c) => [`run of "${c}"`, c.repeat(n)] as [string, string]);
  const repeats: Array<[string, string]> = [
    ['a@a. repeated', 'a@a.'.repeat(n / 4)],
    ['1. repeated', '1.'.repeat(n / 2)],
    ['+1 ( repeated', '+1 ('.repeat(n / 4)],
    ['send me the repeated', 'send me the '.repeat(n / 12)],
    ['pay … repeated', 'pay the fee '.repeat(n / 12)],
    ['a.b repeated', 'a.b'.repeat(n / 3)],
    ['P.a. repeated', 'P.a.'.repeat(n / 4)],
    ['£1,000 repeated', '£1,000,'.repeat(n / 7)],
    ['gb82 repeated', 'gb82 west '.repeat(n / 10)],
    ['bc1 repeated', 'bc1q'.repeat(n / 4)],
    ['don\'t tell repeated', "don't tell the ".repeat(n / 15)],
    ['http repeated', 'http://'.repeat(n / 7)],
  ];
  return [...runs, ...repeats];
}

const PER_PATTERN_BUDGET_MS = 750; // generous for slow CI runners; typical runs are far below

describe('adversarial timing', () => {
  const inputs = adversarial(50_000);
  it.each(patterns)('%s stays within budget on every adversarial input', (_id, re) => {
    let worst = 0;
    let worstName = '';
    for (const [name, text] of inputs) {
      const r = new RegExp(re.source, re.flags);
      const t0 = performance.now();
      let count = 0;
      for (let m = r.exec(text); m && count < 2000; m = r.exec(text)) {
        count++;
        if (m[0].length === 0) r.lastIndex++;
        if (!r.global) break;
      }
      const dt = performance.now() - t0;
      if (dt > worst) {
        worst = dt;
        worstName = name;
      }
    }
    expect(worst, `slowest input: ${worstName} (${worst.toFixed(0)} ms)`).toBeLessThan(PER_PATTERN_BUDGET_MS);
  });

  it('the whole engine handles maximum-length adversarial messages quickly', () => {
    let worst = 0;
    let worstName = '';
    for (const [name, text] of adversarial(MAX_INPUT)) {
      const t0 = performance.now();
      analyze(text.slice(0, MAX_INPUT));
      const dt = performance.now() - t0;
      if (dt > worst) {
        worst = dt;
        worstName = name;
      }
    }
    expect(worst, `slowest input: ${worstName} (${worst.toFixed(0)} ms)`).toBeLessThan(2000);
  });
});
