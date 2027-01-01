// Takes README screenshots (light, dark and mobile dark) with Playwright at deviceScaleFactor 2.
// Run with: npm run build && npm run screenshots
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const PORT = 4174;
const out = fileURLToPath(new URL('../docs/screenshots/', import.meta.url));
// A realistic, invented scam text.
const SAMPLE = 'E-ZPass: You have an unpaid toll balance of $6.99. To avoid a late fee of $50, pay within 24 hours at https://ezpass-tolls.com-pay.top/pay. Final notice.';

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
try {
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(`http://localhost:${PORT}/`)).ok) break;
    } catch {
      await new Promise((r) => setTimeout(r, 200));
    }
  }
  await mkdir(out, { recursive: true });
  const browser = await chromium.launch();
  const shots = [
    { name: 'scamr-light.png', scheme: 'light', viewport: { width: 1100, height: 1500 } },
    { name: 'scamr-dark.png', scheme: 'dark', viewport: { width: 1100, height: 1500 } },
    { name: 'scamr-mobile-dark.png', scheme: 'dark', viewport: { width: 390, height: 1400 } },
  ];
  for (const s of shots) {
    const context = await browser.newContext({ viewport: s.viewport, deviceScaleFactor: 2, colorScheme: s.scheme, reducedMotion: 'reduce', serviceWorkers: 'block' });
    const page = await context.newPage();
    await page.goto(`http://localhost:${PORT}/`);
    await page.getByRole('textbox', { name: 'Message' }).fill(SAMPLE);
    await page.getByRole('button', { name: 'Check message' }).click();
    await page.locator('.verdict').waitFor();
    // Start the picture at the message box so the verdict and highlights are in view.
    await page.evaluate(() => {
      const form = document.getElementById('check-form');
      window.scrollTo(0, form ? form.getBoundingClientRect().top + window.scrollY - 16 : 0);
    });
    await page.screenshot({ path: `${out}${s.name}` });
    console.log(`wrote docs/screenshots/${s.name}`);
    await context.close();
  }
  await browser.close();
} finally {
  server.kill();
}
