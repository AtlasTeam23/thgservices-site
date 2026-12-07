import { afterEach, describe, expect, it, vi } from 'vitest';
import { NOTES_MAX, buildLeadQuikPayload, buildNotes, sendToLeadQuik } from '../src/leadquik';
import type { LeadPayload } from '../src/validation';

const URL_OK = 'https://hooks.leadquik.example/concierge?token=placeholder-not-a-real-token';
const URL_OTHER_SOURCE =
  'https://knocrigsnrfkahrvgzch.supabase.co/functions/v1/inbound-lead-webhook?business=leadquik-internal&token=placeholder-not-a-real-token&source=other';

const lead = (overrides: Partial<LeadPayload> = {}): LeadPayload => ({
  sessionId: '3f2b8c1e-5d4a-4e7b-9a10-0c1d2e3f4a5b',
  name: 'Jane Doe',
  phone: '7705551234',
  email: 'jane@example.com',
  business: 'Doe Plumbing',
  need: 'Missed calls',
  callbackWindow: 'midday_11_1',
  consent: true,
  transcript: [{ role: 'user', content: 'hi', at: '2026-11-03T21:00:10.000Z' }],
  page: { url: 'https://thgservices.io/', utm: { utm_source: 'google' } },
  ...overrides,
});

const posted = (input: unknown): URL => new URL(String(input));

afterEach(() => vi.restoreAllMocks());

describe('buildLeadQuikPayload', () => {
  it('has exactly the inbound-lead-webhook fields', () => {
    const payload = buildLeadQuikPayload(lead());
    expect(Object.keys(payload).sort()).toEqual(['email', 'name', 'notes', 'phone', 'service_needed']);
    expect(payload).toMatchObject({
      name: 'Jane Doe',
      phone: '7705551234',
      email: 'jane@example.com',
      service_needed: 'Missed calls',
    });
    expect(payload).not.toHaveProperty('source');
    expect(payload).not.toHaveProperty('need');
    expect(payload).not.toHaveProperty('transcript');
    expect(payload).not.toHaveProperty('slot_start');
    expect(payload).not.toHaveProperty('sms_consent');
  });

  it('maps need onto service_needed and trims it', () => {
    expect(buildLeadQuikPayload(lead({ need: '  Missed calls after hours  ' })).service_needed).toBe(
      'Missed calls after hours',
    );
  });

  it('sends an empty string, not undefined, when the visitor gave no email', () => {
    expect(buildLeadQuikPayload(lead({ email: undefined })).email).toBe('');
  });
});

describe('buildNotes', () => {
  it('puts the callback window, business, and transcript into notes', () => {
    const notes = buildNotes(lead());
    expect(notes).toContain('Callback window: Midday (11 AM–1 PM ET)');
    expect(notes).toContain('Business: Doe Plumbing');
    expect(notes).toContain('You: hi');
    expect(notes.length).toBeLessThanOrEqual(NOTES_MAX);
  });

  it('keeps the most recent turns and stays within NOTES_MAX on a long transcript', () => {
    const transcript = Array.from({ length: 60 }, (_, i) => ({
      role: (i % 2 === 0 ? 'user' : 'assistant') as 'user' | 'assistant',
      content: `turn ${i} ${'x'.repeat(200)}`,
      at: `2026-11-03T21:00:${String(i).padStart(2, '0')}.000Z`,
    }));
    const notes = buildNotes(lead({ transcript, need: 'n'.repeat(500), business: 'B'.repeat(120) }));
    expect(notes.length).toBeLessThanOrEqual(NOTES_MAX);
    expect(notes).toMatch(/\(earlier \d+ messages omitted\)/);
    expect(notes).toContain('turn 59');
    expect(notes).not.toContain('turn 0 ');
  });
});

describe('sendToLeadQuik', () => {
  it.each([undefined, ''])('is a no-op without a URL (%j)', async (url) => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    expect(await sendToLeadQuik(lead(), url)).toBe('skipped');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('posts JSON, forces source=web on the query string, and reports ok on a 2xx', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 200 }));
    expect(await sendToLeadQuik(lead(), URL_OK)).toBe('ok');
    const [target, init] = fetchSpy.mock.calls[0]!;
    const url = posted(target);
    expect(url.origin + url.pathname).toBe('https://hooks.leadquik.example/concierge');
    expect(url.searchParams.get('source')).toBe('web');
    expect(url.searchParams.get('token')).toBe('placeholder-not-a-real-token');
    expect(init?.method).toBe('POST');
    expect(new Headers(init?.headers).get('Content-Type')).toBe('application/json');
    expect(JSON.parse(String(init?.body))).toMatchObject({ name: 'Jane Doe', service_needed: 'Missed calls' });
  });

  it('overwrites source=other (and any other source) with source=web, keeping business and token', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 200 }));
    expect(await sendToLeadQuik(lead(), URL_OTHER_SOURCE)).toBe('ok');
    const url = posted(fetchSpy.mock.calls[0]![0]);
    expect(url.searchParams.get('source')).toBe('web');
    expect(url.searchParams.get('business')).toBe('leadquik-internal');
    expect(url.searchParams.get('token')).toBe('placeholder-not-a-real-token');
    expect(url.pathname).toBe('/functions/v1/inbound-lead-webhook');
  });

  it.each([400, 401, 500, 503])('reports failed on a %i, without retrying', async (status) => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('no', { status }));
    expect(await sendToLeadQuik(lead(), URL_OK)).toBe('failed');
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('reports failed on a network error', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('down'));
    expect(await sendToLeadQuik(lead(), URL_OK)).toBe('failed');
  });

  it('times out a hanging request and reports failed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(
      (_input, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
        }),
    );
    const started = Date.now();
    expect(await sendToLeadQuik(lead(), URL_OK, 50)).toBe('failed');
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(Date.now() - started).toBeLessThan(3000);
  });

  it.each(['http://hooks.leadquik.example/x', 'ftp://hooks.leadquik.example/x', 'javascript:alert(1)', 'not a url'])(
    'refuses %j without calling anything',
    async (url) => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const fetchSpy = vi.spyOn(globalThis, 'fetch');
      expect(await sendToLeadQuik(lead(), url)).toBe('failed');
      expect(fetchSpy).not.toHaveBeenCalled();
    },
  );

  it.each(['http://localhost:9000/hook', 'http://127.0.0.1:9000/hook'])('allows plain http for local development (%s)', async (url) => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}', { status: 200 }));
    expect(await sendToLeadQuik(lead(), url)).toBe('ok');
  });

  it('never logs the URL (it is the credential) or lead details', async () => {
    const lines: string[] = [];
    const capture = (...args: unknown[]) => void lines.push(args.map(String).join(' '));
    vi.spyOn(console, 'log').mockImplementation(capture);
    vi.spyOn(console, 'warn').mockImplementation(capture);
    vi.spyOn(console, 'error').mockImplementation(capture);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('no', { status: 500 }));
    await sendToLeadQuik(lead(), URL_OK);
    await sendToLeadQuik(lead(), URL_OTHER_SOURCE);
    await sendToLeadQuik(lead(), 'http://insecure.example/secret-path');
    const text = lines.join('\n');
    expect(text).not.toContain('placeholder-not-a-real-token');
    expect(text).not.toContain('secret-path');
    expect(text).not.toContain('Jane');
    expect(text).not.toContain('7705551234');
    expect(text).toContain('"event":"leadquik_error"');
    expect(text).toContain('"status":500');
  });
});
