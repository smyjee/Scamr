# Scamr

**Is this message a scam?** Paste a suspicious text, WhatsApp message or DM, email or voicemail transcript. Scamr tells you, in plain English, **which scam it matches**, marks the words that gave it away, and says **what to do now** and **where to report it**:

> This looks like a **toll, parking or traffic fine scam** pretending to be **E-ZPass**.

It is one of a family of small, privacy-first security tools (alongside Linkr, MailCheckr, Promptr and Passwordr), all hosted free on Cloudflare.

| Light | Dark (mobile) |
| --- | --- |
| ![Scamr in light mode, flagging a fake E-ZPass toll text](docs/screenshots/scamr-light.png) | ![Scamr in dark mode on a phone](docs/screenshots/scamr-mobile-dark.png) |

![Scamr in dark mode on desktop](docs/screenshots/scamr-dark.png)

## Why it matters

Most fraud now starts with a message: an unpaid toll, a parcel fee of £1.45, "Hi Mum, this is my new number", a bank asking you to move money to a "safe account", a job that pays you to like videos. These messages are written to make you act before you think, and they're hard to tell apart from real ones.

Scamr is built for non-experts: parents, grandparents, small-business staff, anyone who has been forwarded a worrying text. It gives one clear verdict (**Looks OK**, **Be careful** or **Likely scam**) and names the scam playbook, with how it works and what the scammer wants next. It highlights the pressure tricks and payment requests in the message itself and explains each finding. Then it lists the steps to take, including what to do if you already paid or shared a code, and the official places to report it in your country. The raw details sit behind **Technical details** toggles.

### What makes it safe to use

- **The message never leaves your device.** Everything runs in your browser. The one exception is the optional **Explain in more detail** button, which is off unless configured and shows exactly what it would send before anything is sent.
- **It never opens anything in the message.** Scamr doesn't fetch, preview or follow links, doesn't call or look up numbers, and doesn't load images. A unit test and ESLint rules enforce this.
- **No analytics, no tracking, no cookies.** See [docs/PRIVACY.md](docs/PRIVACY.md).
- **Nothing from the message is ever clickable.** Links are shown as text, with the real website name in bold. The message is rendered with text nodes only, and there is no `innerHTML` anywhere.
- **It's honest:** the verdict is a heuristic, and "Looks OK" is not a guarantee.

## What it checks

- **A. Scam playbooks (18).** Each one has rules that must all be met, so an ordinary delivery notice or a "Hi Mum" text without a money request stays clean. Each has an explainer of how the scam works and what the scammer wants next. The playbooks:
  - one-time passcode theft
  - bank "safe account"
  - sextortion
  - "Hi Mum, new number"
  - job or task
  - tech support or refund
  - prize, lottery or inheritance
  - crypto giveaway or recovery
  - romance or investment ("pig-butchering")
  - fake buyer or overpayment
  - parcel delivery fee
  - toll, parking or traffic fine
  - tax refund or tax debt
  - utility cut-off
  - rental deposit
  - government benefit or grant
  - account suspension or "verify your account"
  - fake charity or disaster appeal
- **B. Manipulation tactics,** with the quoted words highlighted:
  - urgency
  - threats
  - secrecy
  - fake authority
  - too good to be true
  - emotional pressure
  - moving to another app
  - requests for a code, PIN or password
  - remote-access apps
  - requests for personal details

  A negation guard means "never share this code" counts as safety advice, not a request.
- **C. Payment red flags:**
  - gift cards
  - crypto payments and wallet addresses
  - "safe account" transfers
  - small "release" or redelivery fees
  - payment apps
  - bank details sent in a message
- **D. Sender and contact signals:**
  - a brand named in the message with a link to someone else's website
  - a company writing from a free email address
  - premium-rate and one-ring numbers
  - international numbers, judged relative to your region
  - "reply YES" bait
- **E. Links,** shown as text only and never opened:
  - the real destination, in bold
  - look-alike and confusable brand domains (Linkr's brand list, about 110 brands across the US, UK, Canada, Australia and India)
  - `@` tricks
  - IP addresses
  - short links
  - risky endings
  - dangerous schemes
  - defanged links such as `hxxp://` and `[.]`

  When `VITE_LINKR_URL` is set, each link also gets a **Check this link in Linkr** button. It passes the link in the address fragment, which is never sent to a server.
- **F. Text tricks:**
  - look-alike letters (Cyrillic `а` in "PаyPal")
  - invisible characters
  - `P@yPal` / `Amaz0n` spellings
  - spaced-out brand names
  - all-caps shouting

Scoring weights and verdict thresholds are documented in [docs/PRD.md](docs/PRD.md#scoring-rubric), and a unit test keeps that table in sync with the code.

### Tested against a table of real-world scam scripts

`tests/unit/cases.ts` holds 79 synthetic scam messages and 40 benign ones across the US, UK, Canada, India and Australia. Every playbook has at least two examples. The benign set includes genuine bank codes that say "never share", delivery notices, appointment reminders and friends asking to be paid back. The current results:

- **100%** of scams are not "Looks OK", and 91% are "Likely scam".
- **0%** of benign messages are "Likely scam", and none are "Be careful".

## Sharing a message to Scamr

- **From another app:** when Scamr is installed as an app on Android or desktop Chrome, it appears in the system share sheet. A small service worker turns the shared text into a `#text=` fragment **on the device**, so it never reaches the server.
- **From a link:** `https://<your-scamr>/#text=<url-encoded message>` checks the message straight away. Scamr then clears it from the address bar with `history.replaceState`, so it isn't left in the history or a bookmark.

## Local development

You need Node 20 or later (22 recommended; see `.nvmrc`).

```sh
npm install
npm run dev          # http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm run lint` | ESLint, including the no-network, no-navigation and no-HTML-sink rules |
| `npm run typecheck` | TypeScript for the app and for `worker/` |
| `npm test` | Vitest unit tests, including the detection-rate metrics |
| `npm run test:e2e` | Playwright smoke tests, desktop and mobile (`--trace off`). Builds and serves the site itself |
| `npm run check` | lint, typecheck and unit tests |
| `npm run build` | production build to `dist/` |
| `npm run size` | gzipped bundle sizes, enforcing the 60 KB initial-JS budget |
| `npm run screenshots` | regenerates the README screenshots (run `npm run build` first) |
| `npm run preview:cf` | builds and runs the site plus the Worker locally with Wrangler |
| `npm run deploy` | builds and deploys to Cloudflare with Wrangler |

First run of the e2e tests: `npx playwright install chromium`.

To try the optional AI explanation locally:

1. Copy `.env.example` to `.env.local` and set `VITE_TURNSTILE_SITE_KEY=1x00000000000000000000AA`, Cloudflare's always-pass test key.
2. Copy `.dev.vars.example` to `.dev.vars` and set `TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA`.
3. Run `npm run preview:cf`. Workers AI calls from local dev need a Cloudflare login.

### Bundle size

`npm run size` reports two groups of files:

- **initial:** the page shell referenced by `index.html`, about 3 KB of JS (gzip). This is what the 60 KB budget applies to.
- **deferred:** the analysis engine, about 91 KB (gzip). It includes `tldts` and its bundled Public Suffix List, the brand list and the scam rules. It is loaded from the site's own origin as soon as the browser is idle, or when the message box is focused.

## Deploying to Cloudflare (free tier)

Scamr deploys the same way as my other tools: **Cloudflare Workers with static assets**. `wrangler.jsonc` holds the whole configuration:

- The built site in `dist/` is served as static files, with `public/_headers` applied (CSP and security headers).
- Only `/api/*` reaches the small Worker in `worker/index.ts`, which serves the optional AI explanation. Without a Turnstile key, that feature stays switched off, and Scamr is a fully working static tool.

Nothing in the repo is tied to a domain.

### 1. Deploy

**Option A: from the Cloudflare dashboard, redeploying on every push (recommended)**

1. Go to **dash.cloudflare.com → Workers & Pages → Create**.
2. On the **Workers** tab, choose **Import a repository**, or **Connect to Git** / **Continue with GitHub**.
3. Authorise GitHub if asked, and give Cloudflare access to the **Scamr** repository.
4. Select the repository, then check the settings:
   - Project name: `scamr`. It must match `"name"` in `wrangler.jsonc`.
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
   - Production branch: `main`. Root directory: leave empty.
5. Click **Create and deploy**. After a minute or two, Cloudflare shows the URL, `https://scamr.<your-subdomain>.workers.dev`.

**Option B: from your computer**

```bash
npx wrangler login      # once, opens your browser
npm run deploy          # builds, then `wrangler deploy`
```

Check it works with the example chips:

- **A scam text** should show **Likely scam**.
- **A genuine bank code** should show **Looks OK**.

### 2. Optional: custom subdomain

**Workers & Pages → scamr → Settings → Domains & Routes → Add → Custom domain**, for example `scamr.<your-portfolio-domain>`. The domain must be on Cloudflare; DNS and the certificate are set up automatically.

### 3. Optional: build-time settings

Set these before building: in `.env.local` for Option B, or under **Settings → Build → Variables and secrets** for Option A. Then redeploy.

- `VITE_PORTFOLIO_URL`: adds a "More tools" link to your portfolio.
- `VITE_SITE_ORIGIN`: your public origin, used for a canonical link.
- `VITE_LINKR_URL`: your Linkr address, to show **Check this link in Linkr** next to each link.

### 4. Optional: the AI explanation

Skip this unless you want the "Explain in more detail" button.

1. In the dashboard, go to **Turnstile → Add widget**. Add your Scamr hostname and choose **Managed**.
2. Set the **site key** as the build variable `VITE_TURNSTILE_SITE_KEY`, then redeploy. The button only appears when it's set.
3. Set the **secret key** with `npx wrangler secret put TURNSTILE_SECRET_KEY`, or under **Settings → Variables and secrets → Add → Secret**.
4. Workers AI is already bound as `AI` in `wrangler.jsonc`. Optionally change `AI_MODEL`.
5. Rate limiting:
   - The Worker limits each IP in memory (10 requests per minute, keyed on a SHA-256 hash of the IP).
   - For a stronger limit, add the `ratelimits` binding shown commented out in `wrangler.jsonc`.
   - Or add a WAF rule under **Security → WAF → Rate limiting rules**: `(http.request.uri.path eq "/api/explain" and http.request.method eq "POST")`, by IP, 10 requests per minute, action Block.

## Environment variables

| Name | Where | Required | Description |
| --- | --- | --- | --- |
| `VITE_SITE_ORIGIN` | build variable / `.env.local` | No | Public origin of the site (e.g. `https://scamr.example.com`). Used for the canonical link only. |
| `VITE_PORTFOLIO_URL` | build variable / `.env.local` | No | Your portfolio home page. Fills the shared header and footer slots with a "More tools" link. |
| `VITE_LINKR_URL` | build variable / `.env.local` | No | Your Linkr address. Shows a "Check this link in Linkr" button next to each link. It passes the link as `#url=…`, a fragment that is never sent to a server. If empty, the button is hidden. |
| `VITE_TURNSTILE_SITE_KEY` | build variable / `.env.local` | For AI | Turnstile **site** key (public). If empty, the AI button is hidden. |
| `TURNSTILE_SECRET_KEY` | Worker **secret** / `.dev.vars` | For AI | Turnstile **secret** key, used for server-side verification. Never commit it. |
| `AI_MODEL` | `wrangler.jsonc` vars / `.dev.vars` | No | Workers AI model ID. Default `@cf/meta/llama-3.1-8b-instruct`. |
| `AI` | `wrangler.jsonc` binding | For AI | Workers AI binding (already configured). |
| `RATE_LIMITER` | `wrangler.jsonc` binding | No | Optional Workers rate-limiting binding. |

Secrets only ever go in the git-ignored `.dev.vars` / `.env.local` files, or in Cloudflare. Only the `.example` files are committed.

## Shared header and footer

`index.html` has `<header id="site-header" data-slot="portfolio-header">` and `<footer id="site-footer" data-slot="portfolio-footer">`. Replace their contents with your shared portfolio header and footer. The theme toggle (`#theme-toggle`) can move into the shared header as long as it keeps its id.

## Project layout

```
src/core/         pure, DOM-free analysis (unit-tested): playbooks, cues, links, contacts, tricks, scoring, masking, report channels
src/ui/           DOM rendering, highlights, theme, reporting panel, optional AI panel
src/app.ts        analysis engine chunk (loaded at idle or on focus)
src/main.ts       page shell and #text= hand-off
worker/           Worker for the optional /api/explain endpoint; pure logic in worker/lib/
public/_headers   CSP and security headers
public/share-sw.js share-target service worker (redirects to #text= on the device; no caching, no requests)
docs/             PRD, threat model, privacy notice, screenshots
tests/unit/       Vitest, including the scam and benign message table
tests/e2e/        Playwright smoke tests
scripts/          screenshots, bundle-size report
```

## Further reading

- [docs/PRD.md](docs/PRD.md): goals, non-goals, success metrics, scoring rubric and roadmap
- [docs/THREAT_MODEL.md](docs/THREAT_MODEL.md): STRIDE-lite threat model with verification references
- [docs/PRIVACY.md](docs/PRIVACY.md): exactly what is (and isn't) processed
