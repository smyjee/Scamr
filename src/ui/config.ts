// Build-time configuration. Nothing here is a secret; no domain is hard-coded.
function httpUrl(value: string | undefined): string {
  const v = (value ?? '').trim();
  if (!v) return '';
  try {
    const u = new URL(v);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch {
    return '';
  }
}

export const config = {
  siteOrigin: httpUrl(import.meta.env.VITE_SITE_ORIGIN),
  portfolioUrl: httpUrl(import.meta.env.VITE_PORTFOLIO_URL),
  /** Linkr's address, for the "Check this link in Linkr" hand-off. Empty hides the button. */
  linkrUrl: httpUrl(import.meta.env.VITE_LINKR_URL),
  turnstileSiteKey: (import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '').trim(),
} as const;
