import type { Report } from '../core/analyze';
import { maskMessage } from '../core/mask';
import { config } from './config';
import { append, clear, h } from './dom';
import { deterministicExplanation } from './render';

// Optional "Explain in more detail". Off unless a Turnstile site key is configured.
// Nothing is sent until the person has seen exactly what will be sent and pressed
// "Send". Turnstile is loaded only at that point, with explicit rendering.
const TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
export const MAX_AI_MESSAGE = 4000;

export const aiEnabled = (): boolean => Boolean(config.turnstileSiteKey);

export interface ExplainPayload {
  message: string;
  masked: boolean;
  findingIds: string[];
  playbookId: string | null;
  verdict: string;
}

/** Exactly what is sent (plus the Turnstile token). Pure, so the preview and the request can't differ. */
export function buildPayload(report: Report, mask: boolean): ExplainPayload {
  const text = report.text.slice(0, MAX_AI_MESSAGE);
  return {
    message: mask ? maskMessage(text) : text,
    masked: mask,
    findingIds: [...new Set(report.findings.map((f) => f.id))],
    playbookId: report.playbook?.id ?? null,
    verdict: report.verdict,
  };
}

let turnstileLoading: Promise<void> | null = null;
function loadTurnstile(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  turnstileLoading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = TURNSTILE_SRC; // constant Cloudflare Turnstile URL, allowed by the CSP
    s.async = true;
    s.addEventListener('load', () => resolve());
    s.addEventListener('error', () => {
      turnstileLoading = null;
      reject(new Error('turnstile'));
    });
    document.head.appendChild(s);
  });
  return turnstileLoading;
}

interface AiResponse {
  ok: boolean;
  summary?: string;
  steps?: string[];
}

async function requestExplanation(payload: ExplainPayload, token: string): Promise<AiResponse> {
  // eslint-disable-next-line no-restricted-globals -- the one allowlisted request in the page: POST to our own /api/explain after explicit confirmation. Nothing in the message is ever fetched.
  const res = await fetch('/api/explain', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...payload, turnstileToken: token }),
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
  });
  if (!res.ok) return { ok: false };
  const data = (await res.json()) as AiResponse;
  return data && data.ok && typeof data.summary === 'string' && Array.isArray(data.steps) ? data : { ok: false };
}

function showFallback(out: HTMLElement, report: Report, reason: string): void {
  clear(out);
  append(out, h('p', { class: 'note' }, `${reason} Here is Scamr's own explanation instead:`));
  const ul = h('ul', { class: 'plain-list' });
  const lines = deterministicExplanation(report);
  for (const line of lines.length ? lines : ['Scamr found no common scam signs in this message.']) append(ul, h('li', {}, line));
  append(out, ul);
}

function previewText(p: ExplainPayload): string {
  return [
    `Verdict: ${p.verdict}`,
    `Scam type: ${p.playbookId ?? 'none'}`,
    `Findings: ${p.findingIds.join(', ') || 'none'}`,
    '',
    'Message:',
    p.message,
  ].join('\n');
}

export function mountExplain(slot: HTMLElement, report: Report): void {
  if (!aiEnabled()) return;
  const card = h('section', { class: 'card ai-box', 'aria-labelledby': 'ai-title' });
  const open = h('button', { type: 'button', class: 'secondary-button', id: 'explain-button', 'aria-expanded': 'false', 'aria-controls': 'ai-confirm' }, 'Explain in more detail');
  const confirmBox = h('div', { id: 'ai-confirm', hidden: '' });
  const maskBox = h('input', { type: 'checkbox', id: 'ai-mask', checked: '' }) as HTMLInputElement;
  const preview = h('pre', { class: 'ai-preview', 'aria-label': 'What will be sent', tabindex: '0' });
  const send = h('button', { type: 'button', class: 'primary-button', id: 'ai-send' }, 'Send for an explanation');
  const cancel = h('button', { type: 'button', class: 'secondary-button' }, 'Cancel');
  const turnstileSlot = h('div', { class: 'turnstile-slot' });
  const out = h('div', { class: 'ai-output', 'aria-live': 'polite' });

  const refresh = () => {
    preview.textContent = previewText(buildPayload(report, maskBox.checked));
  };
  maskBox.addEventListener('change', refresh);
  refresh();

  append(
    confirmBox,
    h('p', {}, 'This sends the text below to an AI model on Cloudflare Workers AI, once, to write a plain-English explanation. Nothing is stored. The AI cannot change Scamr\'s verdict.'),
    h('div', { class: 'checkbox-row' }, maskBox, h('label', { for: 'ai-mask' }, 'Remove numbers and email addresses before sending (recommended)')),
    h('p', { class: 'field-label' }, 'What will be sent (plus a one-time human-check token):'),
    preview,
    report.text.length > MAX_AI_MESSAGE ? h('p', { class: 'note' }, `Only the first ${MAX_AI_MESSAGE.toLocaleString('en-GB')} characters are sent.`) : null,
    h('div', { class: 'actions' }, send, cancel),
  );
  append(
    card,
    h('h2', { id: 'ai-title' }, 'Want a longer explanation?'),
    h('p', { class: 'note' }, 'Optional. Nothing is sent unless you confirm on the next step.'),
    open,
    confirmBox,
    turnstileSlot,
    out,
  );

  const toggle = (show: boolean) => {
    confirmBox.hidden = !show;
    open.setAttribute('aria-expanded', String(show));
  };
  open.addEventListener('click', () => {
    toggle(open.getAttribute('aria-expanded') !== 'true');
    if (!confirmBox.hidden) maskBox.focus();
  });
  cancel.addEventListener('click', () => {
    toggle(false);
    open.focus();
  });

  send.addEventListener('click', async () => {
    const payload = buildPayload(report, maskBox.checked);
    send.disabled = true;
    toggle(false);
    clear(out);
    append(out, h('p', { class: 'note' }, 'Checking you are human…'));
    try {
      await loadTurnstile();
    } catch {
      showFallback(out, report, 'The AI explanation could not be loaded.');
      send.disabled = false;
      return;
    }
    clear(turnstileSlot);
    const state: { widgetId?: string } = {};
    const finish = () => {
      if (state.widgetId && window.turnstile) window.turnstile.remove(state.widgetId);
      clear(turnstileSlot);
      send.disabled = false;
    };
    state.widgetId = window.turnstile!.render(turnstileSlot, {
      sitekey: config.turnstileSiteKey,
      action: 'explain',
      theme: 'auto',
      callback: async (token) => {
        clear(out);
        append(out, h('p', { class: 'note' }, 'Writing an explanation…'));
        try {
          const r = await requestExplanation(payload, token);
          if (!r.ok) throw new Error('unavailable');
          clear(out);
          append(out, h('h3', {}, 'In more detail'), h('p', {}, r.summary!));
          if (r.steps!.length) {
            const ol = h('ol', { class: 'plain-list' });
            for (const step of r.steps!) append(ol, h('li', {}, step));
            append(out, ol);
          }
          append(out, h('p', { class: 'note' }, `Written by an AI model. Scamr's verdict above ("${report.verdict}") comes from its built-in checks and is unchanged.`));
        } catch {
          showFallback(out, report, 'The AI explanation is not available right now.');
        } finally {
          finish();
        }
      },
      'error-callback': () => {
        showFallback(out, report, 'The human check did not complete.');
        finish();
      },
    });
  });
  append(slot, card);
}
