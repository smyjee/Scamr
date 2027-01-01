import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';

const headersFile = readFileSync(fileURLToPath(new URL('../../public/_headers', import.meta.url)), 'utf8');
const CSP = /Content-Security-Policy: (.+)/.exec(headersFile)![1]!;

const SCAM = 'USPS: Your package is on hold due to an unpaid shipping fee of $1.99. Pay within 12 hours or it will be returned: https://usps-redelivery.top/pay';

/** Track every request and console error, and serve documents with the production CSP from public/_headers. */
async function setup(page: Page) {
  const requests: string[] = [];
  const consoleErrors: string[] = [];
  page.on('request', (r) => requests.push(r.url()));
  page.on('console', (m) => {
    if (m.type() === 'error' || /Content Security Policy|Refused to/i.test(m.text())) consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(e.message));
  await page.route('**/*', async (route) => {
    if (route.request().resourceType() !== 'document') return route.continue();
    const res = await route.fetch();
    await route.fulfill({ response: res, headers: { ...res.headers(), 'content-security-policy': CSP } });
  });
  return { requests, consoleErrors };
}

const messageBox = (page: Page) => page.getByRole('textbox', { name: 'Message' });

async function check(page: Page, text: string) {
  await messageBox(page).fill(text);
  await page.getByRole('button', { name: 'Check message' }).click();
  await expect(page.locator('.verdict')).toBeVisible();
}

async function expectNoLinkTo(page: Page, fragment: string) {
  const anchors = await page.locator('a').evaluateAll((els) => els.map((a) => `${(a as HTMLAnchorElement).href} ${a.textContent ?? ''}`));
  for (const a of anchors) expect(a).not.toContain(fragment);
}

function expectSameOrigin(requests: string[], baseURL: string) {
  const origin = new URL(baseURL).origin;
  const foreign = requests.filter((u) => !u.startsWith('data:') && !u.startsWith('blob:') && new URL(u).origin !== origin);
  expect(foreign).toEqual([]);
}

test('flags a parcel-fee scam, marks the words, shows the link as text only', async ({ page, baseURL }) => {
  const { requests, consoleErrors } = await setup(page);
  const response = await page.goto('/');
  expect((await response!.allHeaders())['content-security-policy']).toBe(CSP);
  await check(page, SCAM);
  await expect(page.locator('.verdict')).toHaveAttribute('data-verdict', 'Likely scam');
  await expect(page.getByTestId('summary')).toContainText('parcel delivery fee scam');
  await expect(page.getByTestId('summary')).toContainText('USPS');
  await expect(page.getByTestId('link-domain')).toHaveText('usps-redelivery.top');
  await expect(page.getByTestId('link-text')).toHaveText('https://usps-redelivery.top/pay');
  await expect(page.locator('mark.hl-tactic').first()).toBeVisible();
  await expect(page.locator('.legend')).toContainText('Pressure tactics');
  await expect(page.getByRole('heading', { name: 'What to do now' })).toBeVisible();
  await expectNoLinkTo(page, 'usps-redelivery');
  // No Linkr button when VITE_LINKR_URL is not set.
  await expect(page.getByRole('link', { name: 'Check this link in Linkr' })).toHaveCount(0);

  // Technical details are behind the toggle.
  const details = page.locator('details.tech').first();
  await expect(details.locator('.tech-text').first()).toBeHidden();
  await details.locator('summary').click();
  await expect(details.locator('.tech-text').first()).toBeVisible();

  expectSameOrigin(requests, baseURL!);
  expect(consoleErrors).toEqual([]);
});

test('example chips: the genuine bank code looks OK, the scam text does not', async ({ page, baseURL }) => {
  const { requests, consoleErrors } = await setup(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'A genuine bank code' }).click();
  await expect(page.locator('.verdict')).toHaveAttribute('data-verdict', 'Looks OK');
  await expect(page.locator('.disclaimer')).toContainText('not a guarantee');
  await page.getByRole('button', { name: 'A scam text' }).click();
  await expect(page.locator('.verdict')).toHaveAttribute('data-verdict', 'Likely scam');
  await expectNoLinkTo(page, 'royalmail-redelivery');
  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(messageBox(page)).toHaveValue('');
  await expect(page.locator('.verdict')).toHaveCount(0);
  expectSameOrigin(requests, baseURL!);
  expect(consoleErrors).toEqual([]);
});

test('#text= hand-off checks the message and clears it from the address bar', async ({ page, baseURL }) => {
  const { requests } = await setup(page);
  await page.goto(`/#text=${encodeURIComponent(SCAM)}`);
  await expect(page.locator('.verdict')).toHaveAttribute('data-verdict', 'Likely scam');
  await expect(messageBox(page)).toHaveValue(SCAM);
  expect(new URL(page.url()).hash).toBe('');
  expectSameOrigin(requests, baseURL!);
});

test('the AI button is hidden when no Turnstile site key is configured', async ({ page }) => {
  await setup(page);
  await page.goto('/');
  await check(page, SCAM);
  await expect(page.getByRole('button', { name: 'Explain in more detail' })).toHaveCount(0);
});

test('theme toggle persists across reloads', async ({ page }) => {
  await setup(page);
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  const toggle = page.locator('#theme-toggle');
  await toggle.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(await page.evaluate(() => localStorage.getItem('scamr-theme'))).toBe('dark');
});

test('keyboard only: skip link, message box, check, results', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'keyboard pass runs on desktop');
  await setup(page);
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to the message checker' })).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(messageBox(page)).toBeFocused();
  await page.keyboard.type('Hi Mum, I dropped my phone, this is my new number. Can you send me £450 for rent today? I will pay you back.');
  await page.keyboard.press('ControlOrMeta+Enter');
  await expect(page.locator('.verdict')).toBeVisible();
  await expect(page.locator('#verdict-title')).toBeFocused();
  await expect(page.locator('.verdict')).not.toHaveAttribute('data-verdict', 'Looks OK');
});

test('an over-long message gets a clear error', async ({ page }) => {
  await setup(page);
  await page.goto('/');
  await messageBox(page).fill('a'.repeat(20_001));
  await page.getByRole('button', { name: 'Check message' }).click();
  await expect(page.getByRole('alert')).toContainText('up to 20,000');
});

test('reporting: region picker, official links only, copy a summary', async ({ page, context, baseURL }, info) => {
  const { requests, consoleErrors } = await setup(page);
  if (info.project.name === 'desktop') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await check(page, SCAM);
  const select = page.getByLabel('Where are you?');
  await select.selectOption('UK');
  await expect(page.locator('.channels')).toHaveAttribute('data-region', 'UK');
  await expect(page.locator('.channels')).toContainText('7726');
  await expect(page.getByRole('link', { name: 'Open reportfraud.police.uk' })).toHaveAttribute('href', 'https://www.reportfraud.police.uk/');
  await expect(select).toBeFocused();
  await select.selectOption('IN');
  await expect(page.locator('.channels')).toContainText('1930');
  await page.getByRole('button', { name: 'Copy a report summary' }).click();
  await expect(page.locator('.copy-status')).not.toBeEmpty();
  if (info.project.name === 'desktop') {
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain('hxxps://usps-redelivery[.]top/pay');
  }
  // The links the page renders are official reporting pages only, never the message's links.
  const hrefs = await page.locator('a[href^="http"]').evaluateAll((els) => els.map((a) => (a as HTMLAnchorElement).href));
  for (const href of hrefs) expect(href).toMatch(/gov\.in|sancharsaathi/);
  await expectNoLinkTo(page, 'usps-redelivery');
  expectSameOrigin(requests, baseURL!);
  expect(consoleErrors).toEqual([]);
});
