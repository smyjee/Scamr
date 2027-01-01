// The analysis engine and result rendering. Loaded as its own chunk (it carries
// the bundled Public Suffix List and the scam rules), fetched from our own origin
// when the browser is idle or the message box is focused, and never re-fetched.
import { analyze, InputTooLongError, type Report } from './core/analyze';
import type { Region } from './core/region';
import { append, clear, h } from './ui/dom';
import { mountExplain } from './ui/explain';
import { reportPanel } from './ui/report';
import { reportView, type RenderOptions } from './ui/render';

export { InputTooLongError };

export interface ShowOptions {
  region: Region;
  /** Called when the reader picks a different region in "Where to report it". */
  onRegion: (region: Region) => void;
  slots?: RenderOptions['slots'];
}

export function showReport(results: HTMLElement, text: string, opts: ShowOptions): Report | null {
  clear(results);
  try {
    const report = analyze(text, { region: opts.region });
    const reportSlot = (slot: HTMLElement, r: Report) => reportPanel(slot, r, opts.region, opts.onRegion);
    append(results, reportView(report, { slots: [reportSlot, mountExplain, ...(opts.slots ?? [])] }));
    return report;
  } catch (err) {
    if (!(err instanceof InputTooLongError)) throw err;
    append(results, h('section', { class: 'card' }, h('p', { class: 'error', role: 'alert' }, `${err.message} Paste just the part you're unsure about.`)));
    return null;
  }
}
