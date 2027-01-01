# Scamr: product requirements

## Problem

Scam messages are now the most common way people lose money to fraud. They arrive as texts, WhatsApp messages, DMs, emails and voicemails, and they are written to rush people into acting before they think: pay a small fee, read out a code, move money to a "safe account", or download an app.

Most people can't tell a scam from a real message by looking at it, and the advice they get ("be careful", "don't click links") doesn't say *what* to look for. Spam filters catch some messages, but they don't explain anything, and messages forwarded between family members skip them entirely.

Existing checkers often want the message sent to a server, which is the wrong habit to teach: the message itself may contain personal details, codes or account numbers.

## Users

- **Everyday people** (parents, grandparents, students) who have received a message that feels off and want a second opinion before acting. Most of them are on a phone.
- **Family helpers** who are sent screenshots and forwarded texts and want something clear to point to.
- **Small-business staff** who receive invoice, delivery and "CEO" messages.
- **Support volunteers** at libraries, charities and community groups who help others spot scams.

## Goals

1. Answer one question, "Is this message a scam?", in plain English with **one clear verdict**: *Looks OK*, *Be careful* or *Likely scam*.
2. **Name the scam playbook** it matches (for example "parcel delivery fee scam"), explain how that scam works and what the scammer wants next.
3. **Show the evidence** by highlighting the words in the message that triggered each finding (urgency, threats, secrecy, payment requests, links).
4. Tell the person **exactly what to do next**, including where to report it in their country.
5. Run **entirely in the browser**. The message never leaves the device unless the person explicitly asks for an optional AI explanation.
6. Work well on a phone, with full keyboard and screen-reader support (WCAG 2.2 AA).

## Non-goals

- **No analytics, telemetry or tracking** of any kind: no beacons, no event endpoints, no error reporting, no cookies, no third-party scripts or fonts.
- Opening, fetching, previewing or following anything in the message: links, phone numbers and images are never touched. Short links are not expanded.
- Reputation look-ups or blocklists that need a network call.
- Storing messages or building a history. The only thing stored is the light/dark theme choice.
- Certainty. Scamr is a heuristic. "Looks OK" is never a guarantee.
- Replacing official reporting channels. Scamr points to them; it does not file reports.

## User stories

- *As someone who just got a text about an unpaid toll*, I paste it and see "Likely scam: toll, parking or traffic fine scam", with the fake link shown as text and its real domain in bold, so I know not to pay.
- *As a parent*, I paste a "Hi Mum, new number" WhatsApp and learn that the scam is to ask for a bank transfer, and that I should call my child on their old number.
- *As a grandparent*, I can read every explanation without knowing what a "domain" is.
- *As a helper*, I copy a plain-text report summary and paste it into a fraud report form.
- *As a cautious person*, I can see that a genuine bank code message ("never share this code") comes out as "Looks OK", and understand why.
- *As someone sharing from another app*, I can use the system share sheet (or Linkr's "Share to Scamr") to hand the message over without typing.
- *As a screen-reader user*, I hear the verdict announced and can reach every highlight and finding with the keyboard.

## Success metrics (no tracking required)

All metrics are measured offline, in the test suite or in the browser's developer tools. Scamr collects nothing from real users.

| Metric | Target | How it's measured |
| --- | --- | --- |
| Detection rate on the scam test table (at least 60 synthetic messages across US, UK, CA, IN, AU) | 100% not "Looks OK" | `tests/unit/analyze.test.ts`: "detection-rate metrics" |
| False-positive rate on the benign test table (at least 30 messages) | 0% "Likely scam" | same test |
| Every playbook covered | at least 2 examples each | same test |
| Every pattern linear-time | 0 lint issues; every pattern and the whole engine within the time budget on adversarial input | `tests/unit/redos.test.ts` |
| Initial JS (gzip) | at most 60 KB | `npm run size` |
| No requests to other origins with the AI feature off | 0 | `tests/e2e/smoke.spec.ts` |
| Lighthouse (mobile) | Accessibility 100, Best Practices 100 | Lighthouse in Chrome DevTools against a deployed preview |

Current results (`npm test`, 2027-01-01):

- **Detection:** 79/79 scams (100%) are not "Looks OK", and 72/79 (91.1%) are "Likely scam".
- **False positives:** 0/40 benign messages (0%) are "Likely scam", and 0/40 are "Be careful".
- **Initial JS:** 3.3 KB gzip. The deferred engine (with the reporting and AI panels) is 91.4 KB gzip.

## Scoring rubric

Every check produces a finding with a fixed weight. The score is the sum of the weights of the **distinct** findings (each ID counts once, at its highest weight), capped at 100.

- **Verdicts:** 0–24 **Looks OK**, 25–59 **Be careful**, 60–100 **Likely scam**.
- **Critical findings** (`critical` severity) always force **Likely scam** and lift the score to at least 90.
- **Playbooks:** a playbook matches only when every group of one of its rules is satisfied (for example: a delivery word, *and* a fee or payment request, *and* a delivery problem or a non-official link). Only the **strongest** matching playbook adds its weight; any others are named as "also has features of" and add nothing.
- **Negation guard:** requests for a code, PIN or password, and cues such as urgency, gift cards, crypto payment, remote access, threats and "safe account", do not count when a negation ("never", "don't", "will not", "no one") appears earlier in the same sentence (within 48 characters). Such advice is reported as `safety-advice` (weight 0) instead. "Don't tell anyone your PIN" is advice, not secrecy.
- **Words inside links and email addresses** are not counted as message cues; links are judged by the link checks.
- **Links are never opened.** A link is "official" when its registrable domain belongs to a brand in the bundled list; official links add no points.
- **Brand–link mismatch** fires when the message names a bank, courier, government body, payment service or similar brand and contains a link that is not an official website of any listed brand.
- **Phone numbers** are "international" relative to the reader's region, which is guessed from the browser language (or the region picked in "Where to report"). Without a region, numbers from +1, +44, +61 and +91 count as local.
- **Release fee** fires for fee wording tied to releasing or receiving something, or a fee together with a small amount (at most 5 in any currency, or ₹200).

### A. Scam playbooks

| Finding ID | Severity | Weight | Title |
| --- | --- | --- | --- |
| `playbook-otp-theft` | high | 50 | Matches the one-time passcode theft scam playbook |
| `playbook-safe-account` | high | 50 | Matches the bank "safe account" scam playbook |
| `playbook-sextortion` | high | 50 | Matches the sextortion scam playbook |
| `playbook-hi-mum` | high | 50 | Matches the "Hi Mum, new number" scam playbook |
| `playbook-job-task` | high | 40 | Matches the job or task scam playbook |
| `playbook-tech-support` | high | 40 | Matches the tech support or refund scam playbook |
| `playbook-prize` | high | 40 | Matches the prize, lottery or inheritance scam playbook |
| `playbook-crypto` | high | 40 | Matches the crypto giveaway or recovery scam playbook |
| `playbook-romance-investment` | high | 40 | Matches the romance or investment ("pig-butchering") scam playbook |
| `playbook-marketplace` | high | 40 | Matches the fake buyer or overpayment scam playbook |
| `playbook-parcel-fee` | high | 35 | Matches the parcel delivery fee scam playbook |
| `playbook-toll-fine` | high | 35 | Matches the toll, parking or traffic fine scam playbook |
| `playbook-tax` | high | 35 | Matches the tax refund or tax debt scam playbook |
| `playbook-utility` | high | 35 | Matches the utility cut-off scam playbook |
| `playbook-rental` | high | 45 | Matches the rental deposit scam playbook |
| `playbook-benefits` | high | 35 | Matches the government benefit or grant scam playbook |
| `playbook-account-suspension` | high | 30 | Matches the account suspension or "verify your account" scam playbook |
| `playbook-charity` | high | 25 | Matches the fake charity or disaster appeal playbook |

### B. Manipulation tactics

| Finding ID | Severity | Weight | Title |
| --- | --- | --- | --- |
| `share-code` | high | 40 | Asks for a code, PIN or password |
| `remote-access` | high | 45 | Asks you to install a remote-access app |
| `secrecy` | medium | 25 | Asks you to keep it secret |
| `threat` | medium | 20 | Threatens you |
| `too-good` | medium | 20 | Too good to be true |
| `move-app` | medium | 20 | Asks you to move to another app |
| `urgency` | low | 15 | Rushes you |
| `authority` | low | 15 | Claims to be an authority |
| `emotional` | low | 10 | Plays on your emotions |
| `personal-details` | medium | 20 | Asks for personal or ID details |

### C. Payment red flags

| Finding ID | Severity | Weight | Title |
| --- | --- | --- | --- |
| `safe-account-transfer` | high | 45 | Asks you to move money to a "safe" account |
| `gift-card` | high | 40 | Asks for payment in gift cards |
| `crypto-payment` | medium | 30 | Asks for payment in crypto |
| `crypto-wallet` | medium | 30 | Contains a crypto wallet address |
| `release-fee` | medium | 20 | Asks for a small fee to release something |
| `payment-app` | low | 10 | Mentions an instant payment app |
| `bank-details` | low | 15 | Contains bank account details |

### D. Sender and contact signals

| Finding ID | Severity | Weight | Title |
| --- | --- | --- | --- |
| `brand-link-mismatch` | high | 40 | Link doesn't belong to the company named |
| `freemail-company` | medium | 25 | Company using a free email address |
| `premium-rate` | medium | 25 | Premium-rate or one-ring phone number |
| `intl-number` | low | 10 | Unexpected international number |
| `reply-bait` | low | 10 | Asks you to reply |

### E. Links (never opened)

| Finding ID | Severity | Weight | Title |
| --- | --- | --- | --- |
| `link-dangerous-scheme` | critical | 100 | Dangerous link type |
| `link-confusable-brand` | critical | 100 | Fake brand website made of look-alike letters |
| `link-lookalike` | high | 45 | Look-alike website name |
| `link-userinfo` | high | 45 | Link hides its real address after "@" |
| `link-ip` | medium | 25 | Link is a number, not a website name |
| `link-shortener` | medium | 20 | Short link hides where it goes |
| `link-risky-tld` | low | 15 | Website ending often used by scams |
| `link-official` | info | 0 | Link goes to an official website |

### F. Text tricks

| Finding ID | Severity | Weight | Title |
| --- | --- | --- | --- |
| `obfuscated-brand` | high | 35 | Deliberate misspellings to dodge filters |
| `homoglyph` | high | 40 | Look-alike letters from other alphabets |
| `invisible-chars` | medium | 25 | Hidden invisible characters |
| `shouting` | low | 5 | Lots of capital letters |

### Information only

| Finding ID | Severity | Weight | Title |
| --- | --- | --- | --- |
| `claims-brand` | info | 0 | Names a company or organisation |
| `safety-advice` | info | 0 | Contains standard safety advice |
| `no-signals` | info | 0 | No common scam signs found |

## Roadmap

- **Screenshot input:** read the text from a screenshot on-device (no upload), as Linkr reads QR codes.
- **More languages:** cue lists for Spanish, French, Hindi and Punjabi messages, with language-specific negation.
- **Share to Scamr from Linkr:** Linkr passes the whole message through the `#text=` fragment.
- **Installable app:** a service worker that caches the app shell for offline use (only if it stays small and cannot see message content).
- **Voice notes:** on-device transcription of voicemail, if a small, private speech model becomes practical in the browser.
- **Growing the test table** with every new scam script reported by users (through GitHub issues, never through the app).
