import { WINDOW_LABELS } from './copy';
import { clampLength, singleLine } from './sanitize';
import type { LeadPayload, TranscriptEntry } from './validation';

/** JSON body POSTed to LEADQUIK_WEBHOOK_URL. Documented in README.md; keep them in sync. */
export interface LeadQuikPayload {
  name: string;
  /** Ten digits, no punctuation. */
  phone: string;
  /** Empty string when the visitor gave none. */
  email: string;
  /** Mapped from the visitor's "need". */
  service_needed: string;
  notes: string;
}

export type LeadQuikResult = 'ok' | 'failed' | 'skipped';

const TIMEOUT_MS = 5000;
/** Notes must stay small enough for the CRM field; a 60-turn transcript is far larger. */
export const NOTES_MAX = 4000;
const TRANSCRIPT_MAX_ENTRIES = 20;

const speaker = (role: TranscriptEntry['role']): string =>
  role === 'user' ? 'You' : 'THG AI Concierge Agent';

const omittedPrefix = (count: number): string =>
  count > 0 ? `(earlier ${count} messages omitted)\n` : '';

export const buildNotes = (lead: LeadPayload): string => {
  const header = `Callback window: ${WINDOW_LABELS[lead.callbackWindow]}\nBusiness: ${singleLine(lead.business)}\n\nChat:\n`;
  const budget = Math.max(0, NOTES_MAX - header.length);
  const lines = lead.transcript.map((entry) => `${speaker(entry.role)}: ${entry.content}`);
  if (lines.length === 0) return clampLength(`${header}(no chat before the form)`, NOTES_MAX);

  // Newest turns first. Drop older ones until the prefix + remaining lines fit NOTES_MAX.
  const kept = lines.slice(-TRANSCRIPT_MAX_ENTRIES);
  let omitted = lines.length - kept.length;
  while (kept.length > 0) {
    const chat = omittedPrefix(omitted) + kept.join('\n');
    if (chat.length <= budget) return header + chat;
    kept.shift();
    omitted += 1;
  }
  return header + clampLength(lines[lines.length - 1]!, budget);
};

export const buildLeadQuikPayload = (lead: LeadPayload): LeadQuikPayload => ({
  name: lead.name,
  phone: lead.phone,
  email: lead.email ?? '',
  service_needed: lead.need.trim(),
  notes: buildNotes(lead),
});

const isAllowedUrl = (url: URL): boolean =>
  url.protocol === 'https:' ||
  (url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname));

/**
 * The inbound-lead-webhook reads `source` from the query string. `source=web` labels
 * the row as a website lead. Any other value (or a missing one, which the webhook
 * treats as zapier) is overwritten here so a mis-copied secret cannot send source=other.
 * The URL is the credential, so the rewritten href is never logged.
 */
const withWebSource = (url: URL): URL => {
  const next = new URL(url.href);
  next.searchParams.set('source', 'web');
  return next;
};

/**
 * Forwards the lead to LeadQuik's inbound-lead-webhook. POSTs JSON to the URL held in
 * the LEADQUIK_WEBHOOK_URL secret (https only; http://localhost is allowed for development).
 * A no-op ('skipped') when the URL is empty. The URL is the credential, so it is never logged.
 */
export const sendToLeadQuik = async (
  lead: LeadPayload,
  url: string | undefined,
  timeoutMs: number = TIMEOUT_MS,
): Promise<LeadQuikResult> => {
  // The caller passes the trimmed value from leadquikUrl(env); blank means "not configured".
  const target = url;
  if (!target) return 'skipped';

  let parsed: URL;
  try {
    parsed = new URL(target);
  } catch {
    console.error(JSON.stringify({ event: 'leadquik_error', reason: 'invalid_url' }));
    return 'failed';
  }
  if (!isAllowedUrl(parsed)) {
    console.error(JSON.stringify({ event: 'leadquik_error', reason: 'url_not_https' }));
    return 'failed';
  }

  const destination = withWebSource(parsed);

  try {
    const response = await fetch(destination, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildLeadQuikPayload(lead)),
      signal: AbortSignal.timeout(timeoutMs),
    });
    await response.body?.cancel();
    if (response.ok) {
      console.log(JSON.stringify({ event: 'leadquik', status: response.status }));
      return 'ok';
    }
    console.error(JSON.stringify({ event: 'leadquik_error', status: response.status }));
    return 'failed';
  } catch (error) {
    console.error(JSON.stringify({ event: 'leadquik_error', status: 0, error: (error as Error)?.name ?? 'Error' }));
    return 'failed';
  }
};
