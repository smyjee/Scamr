import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { analyze } from '../../src/core/analyze';
import { BENIGN, SCAMS } from './cases';

const root = fileURLToPath(new URL('../..', import.meta.url));

function files(dir: string): string[] {
  let names: string[];
  try {
    names = readdirSync(dir);
  } catch {
    return [];
  }
  return names.flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : /\.(ts|js)$/.test(p) ? [p] : [];
  });
}

// The only two places allowed to make a network request. Neither ever requests anything from the message.
export const NETWORK_ALLOWLIST = ['src/ui/explain.ts', 'worker/lib/turnstile.ts'];
const NETWORK_API = /(?<!async\s+)\bfetch\s*\(|XMLHttpRequest|sendBeacon|new\s+WebSocket|new\s+EventSource|window\.open\s*\(|location\.(?:assign|replace|href\s*=)|document\.cookie|new\s+Image\s*\(|importScripts\s*\(/;

describe('Scamr never fetches, opens or follows anything in the message', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('analysis makes no network calls for any example', () => {
    const boom = vi.fn(() => {
      throw new Error('network access attempted');
    });
    vi.stubGlobal('fetch', boom);
    vi.stubGlobal('XMLHttpRequest', boom);
    vi.stubGlobal('WebSocket', boom);
    vi.stubGlobal('EventSource', boom);
    vi.stubGlobal('navigator', { sendBeacon: boom });
    for (const c of [...SCAMS, ...BENIGN]) analyze(c.text, { region: c.region });
    expect(boom).not.toHaveBeenCalled();
  });

  it('no source file outside the allowlist references a network API', () => {
    const offenders: string[] = [];
    for (const file of [...files(join(root, 'src')), ...files(join(root, 'worker')), ...files(join(root, 'public'))]) {
      const rel = relative(root, file).split('\\').join('/');
      if (NETWORK_ALLOWLIST.includes(rel)) continue;
      // `async fetch(request)` is the Worker's handler definition, not a network call.
      if (NETWORK_API.test(readFileSync(file, 'utf8'))) offenders.push(rel);
    }
    expect(offenders).toEqual([]);
  });

  it('the ESLint rules reject network calls, beacons, cookies and HTML sinks in app code', async () => {
    const eslint = new ESLint({ cwd: root });
    const [res] = await eslint.lintText(
      [
        'export async function bad(u: string, el: HTMLElement) {',
        '  await fetch(u);',
        '  navigator.sendBeacon(u);',
        '  window.open(u);',
        '  el.innerHTML = u;',
        '  document.cookie = u;',
        "  el.setAttribute('href', u);",
        '  new Image().src = u;',
        '}',
      ].join('\n'),
      { filePath: join(root, 'src/core/bad.ts') },
    );
    const rules = res!.messages.map((m) => m.ruleId);
    expect(rules.filter((r) => r === 'no-restricted-globals').length).toBeGreaterThanOrEqual(1);
    expect(rules.filter((r) => r === 'no-restricted-properties').length).toBeGreaterThanOrEqual(4);
    expect(rules.filter((r) => r === 'no-restricted-syntax').length).toBeGreaterThanOrEqual(2);
  });
});
