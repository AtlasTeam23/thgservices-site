import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const getToken = vi.fn();
vi.mock('../../../components/concierge/turnstile', () => ({ getToken: () => getToken() }));

import { fetchReport, scanSite, unlockReport } from '../api';
import { SCAN_TIMEOUT_MS, UNLOCK_TIMEOUT_MS } from '../config';

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

describe('checker api', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubEnv('VITE_CONCIERGE_API_URL', 'https://worker.test/');
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockReset();
    getToken.mockReset();
    getToken.mockResolvedValue(null);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('posts the scan body with the profile, an empty honeypot and no token when Turnstile is off', async () => {
    fetchMock.mockResolvedValue(json(200, { ok: false, host: 'a.com', reason: 'blocked' }));
    await scanSite({ url: 'a.com', profile: 'health' });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://worker.test/checker/scan');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({ url: 'a.com', profile: 'health', company_website: '' });
  });

  it('sends a fresh Turnstile token on every request and force on a re-check', async () => {
    getToken.mockResolvedValueOnce('t1').mockResolvedValueOnce('t2');
    fetchMock.mockResolvedValue(json(200, { ok: false, host: 'a.com', reason: 'blocked' }));
    await scanSite({ url: 'a.com', profile: 'trade' });
    await scanSite({ url: 'a.com', profile: 'trade', force: true });
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).turnstileToken).toBe('t1');
    const second = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(second.turnstileToken).toBe('t2');
    expect(second.force).toBe(true);
  });

  it('gives up after 35 seconds with a timeout outcome', async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementation(
      (_u: string, init: RequestInit) =>
        new Promise((_r, reject) => {
          init.signal?.addEventListener('abort', () =>
            reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))
          );
        })
    );
    const p = scanSite({ url: 'slow.com', profile: 'trade' });
    await vi.advanceTimersByTimeAsync(SCAN_TIMEOUT_MS - 1);
    let settled = false;
    void p.then(() => (settled = true));
    await Promise.resolve();
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(2);
    expect(await p).toEqual({ kind: 'timeout' });
    expect(SCAN_TIMEOUT_MS).toBe(35000);
  });

  it('maps limits and the launch gate', async () => {
    fetchMock.mockResolvedValueOnce(json(429, { error: 'rate_limited' }));
    expect(await scanSite({ url: 'a.com', profile: 'trade' })).toEqual({ kind: 'rate_limited' });
    fetchMock.mockResolvedValueOnce(json(503, { error: 'capacity' }));
    expect(await scanSite({ url: 'a.com', profile: 'trade' })).toEqual({ kind: 'daily_cap' });
    fetchMock.mockResolvedValueOnce(json(502, { error: 'unavailable' }));
    expect(await scanSite({ url: 'a.com', profile: 'trade' })).toEqual({ kind: 'network' });
    fetchMock.mockResolvedValueOnce(json(502, { ok: false, reason: 'unavailable' }));
    expect(await scanSite({ url: 'a.com', profile: 'trade' })).toEqual({ kind: 'network' });
    fetchMock.mockResolvedValueOnce(json(403, { error: 'verification_failed' }));
    expect(await scanSite({ url: 'a.com', profile: 'trade' })).toEqual({ kind: 'verify' });
    fetchMock.mockResolvedValueOnce(json(503, { error: 'checker_not_ready' }));
    expect(await scanSite({ url: 'a.com', profile: 'trade' })).toEqual({ kind: 'not_ready' });
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    expect(await scanSite({ url: 'a.com', profile: 'trade' })).toEqual({ kind: 'network' });
  });

  it('treats an unknown reason or a malformed success as a network problem, never a crash', async () => {
    fetchMock.mockResolvedValueOnce(json(200, { ok: false, host: 'a.com', reason: 'something_new' }));
    expect(await scanSite({ url: 'a.com', profile: 'trade' })).toEqual({ kind: 'network' });
    fetchMock.mockResolvedValueOnce(json(200, { ok: true }));
    expect(await scanSite({ url: 'a.com', profile: 'trade' })).toEqual({ kind: 'network' });
  });

  it('unlock sends only what it was given, plus the honeypot', async () => {
    fetchMock.mockResolvedValue(json(404, {}));
    await unlockReport({ scanId: 's1', profile: 'trade', industry: 'Home services' });
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      scanId: 's1',
      profile: 'trade',
      industry: 'Home services',
      company_website: '',
    });
  });

  it('unlock returns the server\'s field errors from a 400', async () => {
    fetchMock.mockResolvedValue(json(400, { ok: false, fields: { phone: 'Bad phone' } }));
    expect(await unlockReport({ scanId: 's1', profile: 'trade', industry: 'Home services', name: 'A', email: 'a@b.co', phone: '1' })).toEqual({
      kind: 'fields',
      fields: { phone: 'Bad phone' },
    });
  });

  it('reads reason before the HTTP status: a site failure on a 503 is still that failure', async () => {
    fetchMock.mockResolvedValue(json(503, { ok: false, host: 'a.com', reason: 'site_error' }));
    expect(await scanSite({ url: 'a.com', profile: 'trade' })).toEqual({ kind: 'fail', reason: 'site_error', host: 'a.com' });
  });

  it('unlock and report answer "expired" for reason not_found', async () => {
    fetchMock.mockResolvedValueOnce(json(404, { ok: false, reason: 'not_found' }));
    expect(await unlockReport({ scanId: 's1', profile: 'trade', industry: 'x' })).toEqual({ kind: 'expired' });
    fetchMock.mockResolvedValueOnce(json(200, { ok: false, reason: 'not_found' }));
    expect(await fetchReport('abcdefghijklmnop1234')).toEqual({ kind: 'not_found' });
  });

  it('a 400 with no name, email or phone key is a bad request, not silence', async () => {
    fetchMock.mockResolvedValueOnce(json(400, { ok: false, fields: { scanId: 'bad' } }));
    expect(await unlockReport({ scanId: 's1', profile: 'trade', industry: 'x' })).toEqual({ kind: 'bad_request' });
    fetchMock.mockResolvedValueOnce(json(400, { ok: false }));
    expect(await unlockReport({ scanId: 's1', profile: 'trade', industry: 'x' })).toEqual({ kind: 'bad_request' });
  });

  it('waits up to 60 seconds for an unlock but only 35 for a scan', async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementation(
      (_u: string, init: RequestInit) =>
        new Promise((_r, reject) => {
          init.signal?.addEventListener('abort', () => reject(Object.assign(new Error('a'), { name: 'AbortError' })));
        })
    );
    const p = unlockReport({ scanId: 's1', profile: 'trade', industry: 'x' });
    let done = false;
    void p.then(() => (done = true));
    await vi.advanceTimersByTimeAsync(59000);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1500);
    expect(await p).toEqual({ kind: 'timeout' });
    expect(UNLOCK_TIMEOUT_MS).toBe(60000);
  });

  it('unlock folds a top-level plan into the report', async () => {
    const plan = { summary: 'S', items: [] };
    fetchMock.mockResolvedValue(
      json(200, { ok: true, report_token: 'tok', report: { host: 'a.com' }, plan, emailed: true })
    );
    const out = await unlockReport({ scanId: 's1', profile: 'trade', industry: 'Home services' });
    expect(out.kind).toBe('ok');
    if (out.kind === 'ok') {
      expect(out.report.plan).toEqual(plan);
      expect(out.emailed).toBe(true);
    }
  });

  describe('unlock email_skipped', () => {
    const unlockWith = async (extra: Record<string, unknown>) => {
      fetchMock.mockResolvedValue(
        json(200, { ok: true, report_token: 'tok', report: { host: 'a.com' }, emailed: false, ...extra })
      );
      const out = await unlockReport({ scanId: 's1', profile: 'trade', industry: 'x' });
      if (out.kind !== 'ok') throw new Error('expected ok');
      return out;
    };

    it('maps daily_cap and unavailable', async () => {
      expect((await unlockWith({ email_skipped: 'daily_cap' })).emailSkipped).toBe('daily_cap');
      expect((await unlockWith({ email_skipped: 'unavailable' })).emailSkipped).toBe('unavailable');
    });

    it('gives null for a missing key, an unknown string or a non-string', async () => {
      expect((await unlockWith({})).emailSkipped).toBeNull();
      expect((await unlockWith({ email_skipped: 'something_new' })).emailSkipped).toBeNull();
      expect((await unlockWith({ email_skipped: 5 })).emailSkipped).toBeNull();
      expect((await unlockWith({ email_skipped: null })).emailSkipped).toBeNull();
    });

    it('gives null when the email was sent, whatever the body says', async () => {
      const out = await unlockWith({ emailed: true, email_skipped: 'daily_cap' });
      expect(out.emailed).toBe(true);
      expect(out.emailSkipped).toBeNull();
    });
  });

  it('fetches a report by token with GET and no referrer, and maps 404', async () => {
    fetchMock.mockResolvedValue(json(404, { ok: false, reason: 'not_found' }));
    expect(await fetchReport('abc def')).toEqual({ kind: 'not_found' });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://worker.test/checker/report?r=abc%20def');
    expect(init.method).toBe('GET');
    expect(init.referrerPolicy).toBe('no-referrer');
  });

  it('a saved-report load answered 429 daily_cap is daily_cap, not rate_limited', async () => {
    fetchMock.mockResolvedValueOnce(json(429, { ok: false, error: 'daily_cap' }));
    expect(await fetchReport('abcdefghijklmnop1234')).toEqual({ kind: 'daily_cap' });
  });

  it('answers not_ready without a request when no Worker URL is configured', async () => {
    vi.stubEnv('VITE_CONCIERGE_API_URL', '');
    expect(await scanSite({ url: 'a.com', profile: 'trade' })).toEqual({ kind: 'not_ready' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
