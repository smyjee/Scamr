const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/** Verify a Turnstile token server-side. Nothing from the message is ever fetched. */
export async function verifyTurnstile(token: string, secret: string, ip: string | null): Promise<boolean> {
  if (!secret || !token) return false;
  const form = new FormData();
  form.append('secret', secret);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);
  try {
    // eslint-disable-next-line no-restricted-globals -- the one allowlisted server request: a constant Cloudflare Turnstile endpoint, never anything from the message.
    const res = await fetch(SITEVERIFY, { method: 'POST', body: form });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean; action?: string };
    return data.success === true && (data.action === undefined || data.action === 'explain');
  } catch {
    return false;
  }
}
