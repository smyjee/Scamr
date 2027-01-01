import { FINDINGS, FINDING_IDS } from '../../src/core/findings';
import { PLAYBOOKS_INFO } from '../../src/core/playbook-info';
import { VERDICTS, type FindingId, type PlaybookId, type Verdict } from '../../src/core/types';

export const MAX_BODY_BYTES = 16 * 1024;
export const MAX_MESSAGE_LENGTH = 4000;
export const MAX_FINDINGS = 40;
export const MAX_TOKEN_LENGTH = 2048;

export interface ExplainRequest {
  message: string;
  /** True if the person chose to remove numbers and email addresses; the server masks again. */
  masked: boolean;
  findingIds: FindingId[];
  playbookId: PlaybookId | null;
  verdict: Verdict;
  turnstileToken: string;
}

const ALLOWED_KEYS = new Set(['message', 'masked', 'findingIds', 'playbookId', 'verdict', 'turnstileToken']);
const FINDING_ALLOWLIST: ReadonlySet<string> = new Set(FINDING_IDS);
const PLAYBOOK_ALLOWLIST: ReadonlySet<string> = new Set(Object.keys(PLAYBOOKS_INFO));

export type Validation<T> = { ok: true; value: T } | { ok: false; error: string };

/**
 * Validate the request body strictly. Finding and playbook IDs must be on the
 * allowlist, and the server uses its own descriptions of them, so the message
 * is the only free text that can reach the model.
 */
export function validateExplainRequest(raw: unknown): Validation<ExplainRequest> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, error: 'body must be an object' };
  const obj = raw as Record<string, unknown>;
  for (const k of Object.keys(obj)) if (!ALLOWED_KEYS.has(k)) return { ok: false, error: `unexpected field ${k.slice(0, 32)}` };

  const { message, masked, findingIds, playbookId, verdict, turnstileToken } = obj;
  if (typeof message !== 'string' || !message.trim() || message.length > MAX_MESSAGE_LENGTH) return { ok: false, error: 'invalid message' };
  if (typeof masked !== 'boolean') return { ok: false, error: 'invalid masked' };
  if (!Array.isArray(findingIds) || findingIds.length > MAX_FINDINGS) return { ok: false, error: 'invalid findingIds' };
  if (!findingIds.every((id) => typeof id === 'string' && FINDING_ALLOWLIST.has(id))) return { ok: false, error: 'unknown finding id' };
  if (playbookId !== null && (typeof playbookId !== 'string' || !PLAYBOOK_ALLOWLIST.has(playbookId))) return { ok: false, error: 'unknown playbook id' };
  if (typeof verdict !== 'string' || !(VERDICTS as readonly string[]).includes(verdict)) return { ok: false, error: 'invalid verdict' };
  if (typeof turnstileToken !== 'string' || !turnstileToken || turnstileToken.length > MAX_TOKEN_LENGTH) return { ok: false, error: 'invalid token' };

  return {
    ok: true,
    value: {
      message,
      masked,
      findingIds: [...new Set(findingIds as FindingId[])],
      playbookId: playbookId as PlaybookId | null,
      verdict: verdict as Verdict,
      turnstileToken,
    },
  };
}

export function describeFindings(ids: readonly FindingId[]): string {
  return ids.map((id) => `- ${FINDINGS[id].title}. ${FINDINGS[id].explanation}`).join('\n');
}
