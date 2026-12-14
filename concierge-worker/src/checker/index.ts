import type { LeadEmail, SendOptions } from '../email';
import { sendViaResend } from '../email';
import { checkerDailyEmails, checkerDailyReports, checkerDailyScans, checkerLeadquikUrl, isCheckerGraderConfigured, isEmailConfigured, type Env } from '../env';
import { json, methodNotAllowed, readJson, retryAfterSeconds } from '../http';
import {
  CHECKER_EMAIL_HOURLY,
  CHECKER_REPORT_DAY_LIMIT,
  CHECKER_REPORT_IP,
  CHECKER_SCAN_DAY_LIMIT,
  CHECKER_SCAN_IP,
  CHECKER_SIGNUP_IP,
  chargeLimiter,
  checkerDailyRule,
  checkerEmailDailyRule,
  checkerEmailName,
  checkerReportDailyRule,
  checkerReportDayIpName,
  checkerReportIpName,
  checkerScanDayIpName,
  checkerScanIpName,
  checkerSignupIpName,
  checkerUnlockEmailName,
  checkerUnlockName,
  globalCheckerEmailName,
  globalCheckerReportName,
  globalCheckerScanName,
  hitLimiter,
  orLimiterDown,
  refundLimiter,
  secondsToEtMidnight,
  untilMidnightRule,
  viaLimiter,
} from '../limits';
import type { HitResult } from '../limiter';
import { isRecord } from '../util';
import { buildReportEmail } from './email';
import { isNotReady, notReady, passesTurnstile } from './gate';
import { GRADER_TIMEOUT_MS, PLAN_STORE_TIMEOUT_MS, callGrader, cleanReason, replyStatus, shapeFailure, shapeScan, unavailableBody } from './grader';
import { buildFallbackEmail, buildLeadPayload, sendCheckerLead } from './lead';
import { generatePlan, type ActionPlan, type PlanDeps } from './plan';
import { recordTrap } from './trap';
import {
  BODY_MAX_BYTES,
  CHECKER_MESSAGES,
  REPORT_TOKEN,
  isGated,
  requestCountry,
  validateScan,
  validateUnlock,
} from './validate';

/** Seams for tests (a stubbed model client, no retry delays). Production uses `{}`. */
export interface CheckerDeps {
  plan?: PlanDeps;
  email?: SendOptions;
}

const rateLimited = (resetAt: number): Response =>
  json({ ok: false, error: 'rate_limited' }, 429, { 'Retry-After': retryAfterSeconds(resetAt) });

/** For a per-visitor limit that lasts until the day ends: the page says "tomorrow", not "a few minutes". */
const dailyLimited = (resetAt: number): Response =>
  json({ ok: false, error: 'daily_cap' }, 429, { 'Retry-After': retryAfterSeconds(resetAt) });

/** The limiter is down: without it there are no limits, so the route stops taking requests. */
const unavailable = (): Response => json({ ok: false, error: 'unavailable' }, 503);

const verificationFailed = (): Response => json({ ok: false, error: 'verification_failed' }, 403);

const validationFailed = (fields: Record<string, string>): Response =>
  json({ ok: false, error: 'validation', fields }, 400);

// --- POST /checker/scan ------------------------------------------------------------------

const fakeScan = (gated: boolean): Record<string, unknown> => ({
  ok: true,
  scan_id: crypto.randomUUID(),
  host: 'example.com',
  final_url: 'https://example.com/',
  cached: false,
  checked_at: new Date().toISOString(),
  read_limited: false,
  bot_view: false,
  overall: { score: 70, grade: 'C' },
  seo: { score: 70, grade: 'C' },
  conversion: { score: 70, grade: 'C' },
  summary: { to_fix: 3, to_improve: 4, passing: 20, categories: [] },
  gated,
});

const fakeToken = (): string => {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const handleScan = async (request: Request, env: Env, ctx: ExecutionContext): Promise<Response> => {
  const body = await readJson(request, BODY_MAX_BYTES);
  if (!body.ok) return validationFailed({ url: CHECKER_MESSAGES.urlRequired });
  const validation = validateScan(body.value);
  if (!validation.ok) return validationFailed(validation.fields);
  const scan = validation.value;
  const gated = isGated(request);

  // A bot that fills the hidden field gets a normal-looking answer and nothing outside is called (no grader, no
  // Turnstile check, no email). The hit is counted and logged in the background, so a real visitor caught by the
  // trap can be seen; the answer never changes.
  if (scan.honeypot) {
    ctx.waitUntil(recordTrap(env, 'scan', scan.turnstileToken !== undefined));
    return json(fakeScan(gated));
  }
  if (isNotReady(request, env)) return notReady();

  return orLimiterDown(async () => {
    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    const burst = await viaLimiter(hitLimiter(env, await checkerScanIpName(ip, env.RATE_SALT), CHECKER_SCAN_IP));
    if (!burst.allowed) return rateLimited(burst.resetAt);
    const day = await viaLimiter(
      hitLimiter(env, await checkerScanDayIpName(ip, env.RATE_SALT), untilMidnightRule(CHECKER_SCAN_DAY_LIMIT)),
    );
    if (!day.allowed) return dailyLimited(day.resetAt);

    if (!(await passesTurnstile(request, env, scan.turnstileToken))) return verificationFailed();

    // The site-wide cap moves only for a scan that is about to run, so a refused visitor never uses it up.
    const cap = checkerDailyScans(env);
    const site: HitResult | null = cap === 0 ? null : await viaLimiter(hitLimiter(env, globalCheckerScanName(), checkerDailyRule(cap)));
    if (site === null || !site.allowed) {
      return json({ ok: false, error: 'capacity' }, 503, { 'Retry-After': String(secondsToEtMidnight()) });
    }

    const result = await callGrader(env, { action: 'scan', url: scan.url, profile: scan.profile, force: scan.force });
    if (result.kind === 'unavailable') {
      console.error(JSON.stringify({ event: 'checker_scan', ok: false, status: result.status }));
      return json(unavailableBody, 502);
    }
    const reason = cleanReason(result.body.reason);
    console.log(JSON.stringify({ event: 'checker_scan', ok: result.body.ok === true, status: result.status, ...(reason ? { reason } : {}) }));
    // Rebuilt from an allow-list of known fields, plus `gated`: nothing else the grader sends gets through.
    return json({ ...shapeScan(result.body), gated }, replyStatus(result.status));
  }, unavailable);
};

// --- POST /checker/unlock ----------------------------------------------------------------

/** The stored plan in a report the grader returns for a repeat unlock, if it has a well-formed one. */
const storedPlan = (report: Record<string, unknown>): ActionPlan | null => {
  const plan = report.plan;
  if (!isRecord(plan) || typeof plan.summary !== 'string' || !Array.isArray(plan.items)) return null;
  const items = plan.items
    .filter(isRecord)
    .filter((item) => typeof item.check_id === 'string' && typeof item.text === 'string')
    .map((item) => ({ check_id: item.check_id as string, text: item.text as string }));
  return { summary: plan.summary, items };
};

/** A unit taken from a fixed counter, with what is needed to give it back. */
interface Allowance {
  name: string;
  resetAt: number;
}

/** One of the day's checker emails, taken before a report email is promised (see takeEmailSlot). */
type EmailSlot = ({ ok: true } & Allowance) | { ok: false; reason: 'cap' | 'limiter' };

/** Gives a unit back, best effort: a failure is logged and never thrown. */
const refundSlot = async (env: Env, unit: Allowance): Promise<void> => {
  try {
    await refundLimiter(env, unit.name, 1, unit.resetAt);
  } catch {
    console.error(JSON.stringify({ event: 'limiter_error', where: 'checker_email_refund' }));
  }
};

/**
 * Takes one of the day's report emails, all visitors together (CHECKER_DAILY_EMAILS). It never throws: a fault in
 * this budget must not turn a finished unlock into a 503, so the report is always returned and only the email is
 * dropped (that is why it does not use viaLimiter). Cap 0 refuses without touching the counter.
 *
 * `allowance` is the visitor's once-a-day unit for this scan and address, if this request took it. When the
 * budget holds the email back nothing is sent, so that unit is given back and the visitor can ask again later.
 */
const takeEmailSlot = async (env: Env, allowance: Allowance | null): Promise<EmailSlot> => {
  const refused = async (reason: 'cap' | 'limiter'): Promise<EmailSlot> => {
    if (allowance !== null) await refundSlot(env, allowance);
    return { ok: false, reason };
  };
  const cap = checkerDailyEmails(env);
  if (cap === 0) return refused('cap');
  const name = globalCheckerEmailName();
  let hit: HitResult;
  try {
    hit = await hitLimiter(env, name, checkerEmailDailyRule(cap));
  } catch {
    console.error(JSON.stringify({ event: 'limiter_error', where: 'checker_email' }));
    return refused('limiter');
  }
  return hit.allowed ? { ok: true, name, resetAt: hit.resetAt } : refused('cap');
};

/** Logs a report email the day's budget held back, and gives the page's `email_skipped` value for it. */
const skippedEmail = (reason: 'cap' | 'limiter'): 'daily_cap' | 'unavailable' => {
  console.log(JSON.stringify({ event: 'checker_email_skipped', reason }));
  return reason === 'cap' ? 'daily_cap' : 'unavailable';
};

/**
 * Sends a report email that holds a slot. A send that fails is logged and gives back both the slot (so it does not
 * use up the day's budget) and the visitor's once-a-day allowance (so the visitor can ask again the same day).
 */
const sendReportEmail = async (
  env: Env,
  slot: Allowance,
  allowance: Allowance | null,
  build: () => LeadEmail,
  options: SendOptions | undefined,
): Promise<boolean> => {
  // Building the message is inside the guard too: anything that throws counts as not sent.
  const sent = await (async () => sendViaResend(env, build(), options))().catch(() => false);
  if (sent) return true;
  console.error(JSON.stringify({ event: 'checker_email_failed' }));
  await refundSlot(env, slot);
  if (allowance !== null) await refundSlot(env, allowance);
  return false;
};

const handleUnlock = async (request: Request, env: Env, ctx: ExecutionContext, deps: CheckerDeps | undefined): Promise<Response> => {
  const body = await readJson(request, BODY_MAX_BYTES);
  if (!body.ok) return validationFailed({ scanId: CHECKER_MESSAGES.scanInvalid });
  const gated = isGated(request);
  const validation = validateUnlock(body.value, gated);
  if (!validation.ok) return validationFailed(validation.fields);
  const visitor = validation.value;
  const unlockedAt = new Date().toISOString();

  if (visitor.honeypot) {
    ctx.waitUntil(recordTrap(env, 'unlock', visitor.turnstileToken !== undefined));
    return json({ ok: true, report_token: fakeToken(), report: null, plan: null, emailed: false });
  }
  if (isNotReady(request, env)) return notReady();

  return orLimiterDown(async () => {
    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    const signup = await viaLimiter(hitLimiter(env, await checkerSignupIpName(ip, env.RATE_SALT), CHECKER_SIGNUP_IP));
    if (!signup.allowed) return rateLimited(signup.resetAt);
    // A real unlock mails the address it was given, so one address gets only a few an hour, from anywhere.
    if (visitor.email !== undefined) {
      const mail = await viaLimiter(hitLimiter(env, await checkerEmailName(visitor.email, env.RATE_SALT), CHECKER_EMAIL_HOURLY));
      if (!mail.allowed) return rateLimited(mail.resetAt);
    }
    if (!(await passesTurnstile(request, env, visitor.turnstileToken))) return verificationFailed();

    // 1. Ask the grader for the breakdown (and let it record the competitors). Repeating this is harmless.
    const unlocked = await callGrader(env, {
      action: 'unlock',
      scan_id: visitor.scanId,
      competitors: visitor.competitors,
    });
    if (unlocked.kind === 'unavailable') return json(unavailableBody, 502);
    if (unlocked.body.ok !== true) return json(shapeFailure(unlocked.body), replyStatus(unlocked.status));
    const { report, report_token: token } = unlocked.body;
    if (typeof token !== 'string' || token.length === 0 || !isRecord(report)) {
      console.error(JSON.stringify({ event: 'checker_grader_error', action: 'unlock', status: unlocked.status, reason: 'bad_shape' }));
      return json(unavailableBody, 502);
    }

    // 2. Only the first unlock of a scan each Eastern day lets the lead and the plan happen. A repeat gets the
    // stored report back with no lead and no model call. The page's "Email me a copy" is such a repeat (the
    // same scan with just an email), so one report email per scan and address per day is still allowed.
    const emailRule = untilMidnightRule(1);
    const allowanceName = visitor.email === undefined ? null : await checkerUnlockEmailName(visitor.scanId, visitor.email, env.RATE_SALT);
    const allowanceHit = allowanceName === null ? null : await viaLimiter(hitLimiter(env, allowanceName, emailRule));
    const mayEmail = allowanceHit?.allowed === true;
    // Kept so it can be given back if the day's email budget then holds the email back.
    const allowance: Allowance | null = allowanceName !== null && allowanceHit?.allowed ? { name: allowanceName, resetAt: allowanceHit.resetAt } : null;
    const first = await viaLimiter(hitLimiter(env, checkerUnlockName(visitor.scanId), untilMidnightRule(1)));
    if (!first.allowed) {
      const saved = storedPlan(report);
      // A slot from the day's email budget is taken only when an email would otherwise go out.
      const slot = mayEmail && isEmailConfigured(env) ? await takeEmailSlot(env, allowance) : null;
      const sendCopy = slot !== null && slot.ok;
      const skipped = slot !== null && !slot.ok ? skippedEmail(slot.reason) : undefined;
      console.log(JSON.stringify({ event: 'checker_unlock_repeat', emailed: sendCopy }));
      if (slot !== null && slot.ok) {
        ctx.waitUntil(sendReportEmail(env, slot, allowance, () => buildReportEmail(visitor.email!, report, token, saved), deps?.email));
      }
      return json({ ok: true, report_token: token, report, plan: saved, emailed: sendCopy, ...(skipped ? { email_skipped: skipped } : {}) });
    }

    // 3. The written plan. It never blocks the report.
    const planOutcome = await generatePlan(env, report, visitor.industry, deps?.plan).catch(() => {
      console.error(JSON.stringify({ event: 'checker_plan_failed', reason: 'unexpected' }));
      return { plan: null } as const;
    });
    const plan = planOutcome.plan;

    // 4. Answer now. Storing the plan, the lead (gated visitors only) and the email finish in the background, and
    // none of them can change the answer. `emailed` means an email will be sent: it holds one of the day's slots.
    const country = requestCountry(request);
    const slot = visitor.email !== undefined && isEmailConfigured(env) ? await takeEmailSlot(env, allowance) : null;
    const willEmail = slot !== null && slot.ok;
    const skipped = slot !== null && !slot.ok ? skippedEmail(slot.reason) : undefined;

    const store = async (): Promise<void> => {
      if (!plan) return;
      const stored = await callGrader(
        env,
        { action: 'unlock', scan_id: visitor.scanId, competitors: visitor.competitors, plan },
        PLAN_STORE_TIMEOUT_MS,
      );
      if (stored.kind !== 'reply' || stored.body.ok !== true) {
        console.error(JSON.stringify({ event: 'checker_plan_store_failed', status: stored.status }));
      }
    };

    const lead = async (): Promise<void> => {
      if (!gated || visitor.email === undefined || visitor.phone === undefined) return;
      const payload = buildLeadPayload({
        report,
        token,
        name: visitor.name,
        email: visitor.email,
        phone: visitor.phone,
        okToCall: visitor.okToCall,
        consentText: visitor.consentText,
        consentAt: unlockedAt,
        industry: visitor.industry,
        city: visitor.city,
        country,
      });
      const result = await sendCheckerLead(payload, checkerLeadquikUrl(env)).catch((): 'failed' => 'failed');
      if (result === 'ok') {
        console.log(JSON.stringify({ event: 'checker_lead', delivery: 'leadquik' }));
        return;
      }
      console.error(JSON.stringify({ event: 'checker_lead_undelivered', result }));
      const saved = await sendViaResend(env, buildFallbackEmail(payload), deps?.email).catch(() => false);
      console.log(JSON.stringify({ event: saved ? 'checker_lead_fallback_sent' : 'checker_lead_fallback_failed' }));
      // A fallback email is never held back by the day's email budget, but it is one of the day's emails, so it is counted.
      if (saved) await chargeLimiter(env, globalCheckerEmailName(), checkerEmailDailyRule(checkerDailyEmails(env)), 1).catch(() => undefined);
    };

    const email = async (): Promise<boolean> => {
      if (visitor.email === undefined || slot === null || !slot.ok) return false;
      return sendReportEmail(env, slot, allowance, () => buildReportEmail(visitor.email!, report, token, plan), deps?.email);
    };

    ctx.waitUntil(
      Promise.all([
        store().catch(() => console.error(JSON.stringify({ event: 'checker_plan_store_failed', status: 0 }))),
        lead().catch(() => console.error(JSON.stringify({ event: 'checker_lead_failed', reason: 'unexpected' }))),
        email().catch(() => false),
      ])
        .then(([, , sent]) => console.log(JSON.stringify({ event: 'checker_unlock', gated, plan: plan !== null, emailed: sent === true })))
        .catch(() => undefined),
    );

    return json({ ok: true, report_token: token, report, plan, emailed: willEmail, ...(skipped ? { email_skipped: skipped } : {}) });
  }, unavailable);
};

// --- GET /checker/report -----------------------------------------------------------------

const handleReport = async (request: Request, env: Env): Promise<Response> => {
  if (!isCheckerGraderConfigured(env)) return notReady();
  const token = new URL(request.url).searchParams.get('r') ?? '';
  return orLimiterDown(async () => {
    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    const hit = await viaLimiter(hitLimiter(env, await checkerReportIpName(ip, env.RATE_SALT), CHECKER_REPORT_IP));
    if (!hit.allowed) return rateLimited(hit.resetAt);
    if (!REPORT_TOKEN.test(token)) return json({ ok: false, reason: 'not_found' }, 404);
    const day = await viaLimiter(
      hitLimiter(env, await checkerReportDayIpName(ip, env.RATE_SALT), untilMidnightRule(CHECKER_REPORT_DAY_LIMIT)),
    );
    if (!day.allowed) return dailyLimited(day.resetAt);
    // Like the scan route, the site-wide cap moves only for a read that is about to reach the grader.
    const cap = checkerDailyReports(env);
    const site: HitResult | null = cap === 0 ? null : await viaLimiter(hitLimiter(env, globalCheckerReportName(), checkerReportDailyRule(cap)));
    if (site === null || !site.allowed) {
      return json({ ok: false, error: 'capacity' }, 503, { 'Retry-After': String(secondsToEtMidnight()) });
    }

    const result = await callGrader(env, { action: 'report', report_token: token }, GRADER_TIMEOUT_MS);
    if (result.kind === 'unavailable') return json(unavailableBody, 502);
    console.log(JSON.stringify({ event: 'checker_report', ok: result.body.ok === true, status: result.status }));
    // The visitor's own saved report passes through; a failure is rebuilt from known fields.
    return json(result.body.ok === true ? result.body : shapeFailure(result.body), replyStatus(result.status));
  }, unavailable);
};

// --- routing -----------------------------------------------------------------------------

export const handleChecker = (request: Request, env: Env, ctx: ExecutionContext, pathname: string, deps: CheckerDeps | undefined): Promise<Response> | Response => {
  switch (pathname) {
    case '/checker/scan':
      return request.method === 'POST' ? handleScan(request, env, ctx) : methodNotAllowed('POST, OPTIONS');
    case '/checker/unlock':
      return request.method === 'POST' ? handleUnlock(request, env, ctx, deps) : methodNotAllowed('POST, OPTIONS');
    case '/checker/report':
      return request.method === 'GET' ? handleReport(request, env) : methodNotAllowed('GET, OPTIONS');
    default:
      return json({ error: 'not_found' }, 404);
  }
};
