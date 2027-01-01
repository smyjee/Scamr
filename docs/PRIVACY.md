# Scamr privacy notice

Scamr is built so that the messages you check stay with you.

## No analytics, no tracking, no cookies

Scamr has **no analytics, no tracking pixels, no advertising, no error reporting and no cookies**. It does not use Cloudflare Web Analytics or any other measurement service, and it loads no third-party scripts or web fonts. Scamr doesn't count how many people use it or what they check.

## Your message is checked on your device

When you paste or share a message, Scamr analyses it **in your browser**. The message is not uploaded, logged or stored, and it is not sent to Scamr's server or to anyone else.

Scamr **never opens, visits, previews or follows anything in the message**. It doesn't open links, call or look up phone numbers, or load images, so the sender never learns that you checked it. Links are shown as text only.

## Sharing to Scamr

- **`#text=` links.** The message is carried in the part of the address after `#`, which browsers never send to a server. Scamr reads it once and removes it from the address bar straight away, so it isn't left in your history or bookmarks.
- **The share sheet.** If you install Scamr as an app and share a message to it, a small service worker on your device turns the shared text into a `#text=` address before any request is made, so the text doesn't reach the server. The service worker caches nothing and makes no requests of its own.

  The first time you share, it may not be installed yet. In that case the shared text is sent in the web address to Cloudflare, which serves the page. Scamr doesn't log it (logging is switched off), and the page removes it from the address bar as soon as it loads.

## The "Check this link in Linkr" button

If this deployment shows the button, pressing it opens Linkr, the sister tool, in a new tab. The link is passed in the `#url=` fragment, which is never sent to a server. Linkr checks the link on your device too and doesn't open it either.

## Copy a report summary

**Copy a report summary** builds a plain-text summary on your device and puts it on your clipboard. Links in it are made safe (`hxxps://example[.]com`) so they can't be clicked by accident. Nothing is sent. The official reporting pages open in a new tab only when you choose to follow one of their links.

## Optional AI explanation (only if you ask)

Some deployments offer an **Explain in more detail** button. Nothing is sent unless you press it **and then confirm**. First, Scamr shows you what would be sent:

- **the message**, at most 4,000 characters. **Remove numbers and email addresses** is switched on by default, and it replaces phone, card and account numbers, codes and email addresses with "[number removed]" and "[email removed]".
- **the IDs of the findings** (for example `urgency`, `gift-card`)
- **the scam type** it matched
- **the verdict** (for example "Likely scam")

If you press **Send for an explanation**:

1. Your browser loads Cloudflare Turnstile from `challenges.cloudflare.com` to check you are human. This is the only third-party script, and it is loaded only at that moment. Cloudflare processes that check under its own privacy policy.
2. Your browser sends the items above, and the Turnstile token, to Scamr's `/api/explain` endpoint.
3. Scamr's server removes numbers and email addresses again, if you chose that. It then sends the message, its own descriptions of the findings and the verdict to an AI model on **Cloudflare Workers AI**, and returns the explanation. The AI cannot change the verdict.

Scamr does **not log or store** the message, the explanation or anything derived from them. For rate limiting, the server keeps a short-lived counter keyed on a one-way hash of your IP address. It is held in memory, or in Cloudflare's rate-limiting service, for about a minute, and the raw IP is never stored.

## What is stored on your device

Only your **light/dark theme choice**, saved in your browser's `localStorage` under `scamr-theme`. You can clear it by clearing site data in your browser. Your region for "Where to report it" is guessed from your browser's language each time and is never saved.

## Cloudflare's standard request handling

Scamr is hosted on Cloudflare Workers (static assets). Like any website, loading it means your browser connects to Cloudflare's network, which handles requests (IP address, user agent and so on) as part of normally operating and protecting the service, under Cloudflare's own privacy policy. Scamr adds no logging or tracking of its own on top of that, and your messages are never part of those page requests, apart from the first-share case described above.

## Contact

Questions about this notice can be raised as an issue on the project's repository.
