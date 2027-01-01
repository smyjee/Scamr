import type { Report } from '../core/analyze';
import { CHANNEL_URLS, CHANNELS, REGION_NAMES, reportSummary } from '../core/report-channels';
import type { Region } from '../core/region';
import { append, h } from './dom';
import { allowLinks, safeAnchor } from './links';

// Official reporting pages are the only external links Scamr shows.
allowLinks(CHANNEL_URLS);

const REGIONS = Object.keys(REGION_NAMES) as Region[];

function channelList(region: Region): HTMLElement {
  const list = h('ul', { class: 'channels', 'data-region': region });
  for (const c of CHANNELS[region]) {
    const li = h('li', { class: 'channel' }, h('p', { class: 'channel-when' }, h('span', { class: 'channel-name' }, c.name), ` (${c.when.toLowerCase()})`));
    const row = h('p', { class: 'channel-how' });
    if (c.value) append(row, h('span', { class: 'value' }, c.value));
    if (c.url) {
      const a = safeAnchor(c.url, `Open ${new URL(c.url).hostname.replace(/^www\./, '')}`, { newTab: true });
      if (a) append(row, c.value ? ' · ' : '', a);
    }
    if (row.childNodes.length) append(li, row);
    if (c.note) append(li, h('p', { class: 'note' }, c.note));
    append(list, li);
  }
  return list;
}

/**
 * "Where to report it": a region picker (a guess from the browser language, never
 * saved), the official channels for it, and a plain-text summary to copy.
 */
export function reportPanel(slot: HTMLElement, report: Report, region: Region, onRegion: (r: Region) => void): void {
  const card = h('section', { class: 'card', 'aria-labelledby': 'report-title' });
  const select = h('select', { id: 'report-region' }) as HTMLSelectElement;
  for (const r of REGIONS) {
    const opt = h('option', { value: r }, REGION_NAMES[r]) as HTMLOptionElement;
    if (r === region) opt.selected = true;
    append(select, opt);
  }
  select.addEventListener('change', () => onRegion(select.value as Region));

  const status = h('span', { class: 'copy-status note', role: 'status' });
  const copy = h('button', { type: 'button', class: 'secondary-button', id: 'copy-report' }, 'Copy a report summary');
  const fallback = h('div', { class: 'copy-fallback' });
  copy.addEventListener('click', async () => {
    const text = reportSummary(report, region);
    fallback.replaceChildren();
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = 'Copied. Paste it into the report form.';
    } catch {
      // Clipboard blocked: show the text to copy by hand.
      const area = h('textarea', { rows: '10', readonly: '', 'aria-label': 'Report summary' }) as HTMLTextAreaElement;
      area.value = text;
      append(fallback, area);
      area.select();
      status.textContent = 'Copying was blocked. Select the text below and copy it.';
    }
  });

  append(
    card,
    h('h2', { id: 'report-title' }, report.verdict === 'Looks OK' ? 'If you still think it\'s a scam, report it' : 'Where to report it'),
    h('div', { class: 'region-row' }, h('label', { for: 'report-region' }, 'Where are you?'), select),
    channelList(region),
    h('p', { class: 'note' }, 'Also block the sender and use "Report junk" or "Report" in your messaging app.'),
    h('div', { class: 'actions' }, copy, status),
    fallback,
    h('p', { class: 'note' }, 'The summary lists the warning signs, the links (made safe so they can\'t be clicked) and the message. It is copied on your device; Scamr doesn\'t send it anywhere.'),
  );
  append(slot, card);
}
