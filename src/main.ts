// Page shell: theme, input and hand-off. The analysis engine (src/app.ts) is a
// separate chunk loaded as soon as the browser is idle, or on first use.
import './styles.css';
import { readHandoff } from './core/handoff';
import { MAX_INPUT } from './core/limits';
import { guessRegion } from './core/region';
import { config } from './ui/config';
import { append, clear, h } from './ui/dom';
import { EXAMPLES } from './ui/examples';
import { applyStoredTheme, initThemeToggle } from './ui/theme';

applyStoredTheme();

type Engine = typeof import('./app');
let enginePromise: Promise<Engine> | null = null;
const engine = (): Promise<Engine> => (enginePromise ??= import('./app'));
const warm = () => void engine().catch(() => (enginePromise = null));

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function showMessage(message: string): void {
  const results = $('results');
  clear(results);
  append(results, h('section', { class: 'card' }, h('p', { class: 'error', role: 'alert' }, message)));
}

function reveal(results: HTMLElement): void {
  const heading = results.querySelector<HTMLElement>('#verdict-title');
  results.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' });
  heading?.focus({ preventScroll: true });
}

// The reader's region: guessed from the browser language, changeable in "Where to report it". Never saved.
let region = guessRegion(navigator.languages ?? [navigator.language]);

async function check(text: string, opts: { reveal?: boolean } = {}): Promise<void> {
  const results = $('results');
  if (!text.trim()) {
    showMessage('Paste a message first.');
    $('message-input').focus();
    return;
  }
  if (text.length > MAX_INPUT) {
    showMessage(`That message has ${text.length.toLocaleString('en-GB')} characters. Scamr checks up to ${MAX_INPUT.toLocaleString('en-GB')}. Paste just the part you're unsure about.`);
    return;
  }
  try {
    const mod = await engine();
    mod.showReport(results, text, {
      region,
      onRegion: (r) => {
        // Phone numbers are judged "international" relative to the region, so check again.
        region = r;
        void check(text, { reveal: false }).then(() => $('report-region').focus());
      },
    });
    if (opts.reveal !== false) reveal(results);
  } catch {
    enginePromise = null;
    showMessage('Scamr could not load its checker. Check your connection and try again.');
  }
}

function portfolioLinks(): void {
  if (!config.portfolioUrl) return;
  for (const [slotId, label] of [['portfolio-link-slot', 'More tools'], ['portfolio-footer-slot', 'See my other privacy-first tools.']] as const) {
    const a = document.createElement('a');
    a.href = config.portfolioUrl; // build-time config, never text from the message
    a.textContent = label;
    $(slotId).appendChild(a);
  }
}

/** Read text handed over in #text=… or /share?text=…, then clear it from the address bar. */
function takeHandoff(input: HTMLTextAreaElement): void {
  const handoff = readHandoff(location);
  // Clear it straight away, so it isn't left in the address bar, history or a bookmark.
  if (handoff || location.pathname === '/share') history.replaceState(null, '', '/');
  if (!handoff || !handoff.text) return;
  input.value = handoff.text;
  void check(handoff.text).then(() => {
    if (handoff.truncated) {
      const note = h('p', { class: 'note' }, `The shared message was longer than ${MAX_INPUT.toLocaleString('en-GB')} characters, so only the start was checked.`);
      $('results').prepend(note);
    }
  });
}

function init(): void {
  initThemeToggle($('theme-toggle'));
  portfolioLinks();
  if (config.turnstileSiteKey) $('privacy-ai').hidden = false;

  const form = $<HTMLFormElement>('check-form');
  const input = $<HTMLTextAreaElement>('message-input');
  input.addEventListener('focus', warm, { once: true });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    void check(input.value);
  });
  input.addEventListener('keydown', (e) => {
    // Ctrl/Cmd+Enter checks; plain Enter adds a new line (messages have several lines).
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      form.requestSubmit();
    }
  });

  const paste = $<HTMLButtonElement>('paste-button');
  if (typeof navigator.clipboard?.readText === 'function') {
    paste.hidden = false;
    paste.addEventListener('click', async () => {
      try {
        // Only ever on this button press, never in the background.
        const text = await navigator.clipboard.readText();
        input.value = text;
        input.focus();
        if (text.trim()) void check(text);
      } catch {
        showMessage('Your browser did not allow pasting. Press and hold in the message box and choose Paste instead.');
        input.focus();
      }
    });
  }
  $('clear-button').addEventListener('click', () => {
    input.value = '';
    clear($('results'));
    input.focus();
  });
  for (const chip of document.querySelectorAll<HTMLButtonElement>('[data-example]')) {
    chip.addEventListener('click', () => {
      const example = EXAMPLES[chip.dataset.example as keyof typeof EXAMPLES];
      if (!example) return;
      input.value = example;
      void check(example);
    });
  }

  takeHandoff(input);
  window.addEventListener('hashchange', () => takeHandoff(input));

  // The share-target service worker turns /share?text=… into /#text=… on the device.
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register('/share-sw.js', { scope: '/' }).catch(() => {
      /* sharing still works through the /share fallback */
    });
  }

  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(warm, { timeout: 2000 });
  else setTimeout(warm, 500);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
