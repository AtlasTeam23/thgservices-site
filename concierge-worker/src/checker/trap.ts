import type { Env } from '../env';
import { CHECKER_TRAP_LOG_EVERY, CHECKER_TRAP_LOG_FIRST, CHECKER_TRAP_RULE, globalCheckerTrapName, hitLimiter } from '../limits';

/**
 * Records a hit on the hidden bot-trap field, so a real visitor who is ever caught by it can be seen. It counts
 * the hit per Eastern day (both routes share one counter) and logs it: each of a day's first 100 hits, then only
 * every 100th, so a flood of bot requests cannot fill the logs. `hasToken` says whether the body carried a
 * Turnstile token: the real page always sends one and a script posting straight to the Worker usually does not,
 * which is what tells a possible real visitor from a plain bot. The token is not checked and nothing outside is
 * called. Logs carry only the route, that boolean and the count, never anything the visitor sent. It never throws
 * and never changes the answer; run it with `ctx.waitUntil`.
 */
export const recordTrap = async (env: Env, route: 'scan' | 'unlock', hasToken: boolean): Promise<void> => {
  let count: number | undefined;
  try {
    count = (await hitLimiter(env, globalCheckerTrapName(), CHECKER_TRAP_RULE)).count;
  } catch {
    console.error(JSON.stringify({ event: 'limiter_error', where: 'checker_trap' }));
  }
  if (count !== undefined && count > CHECKER_TRAP_LOG_FIRST && count % CHECKER_TRAP_LOG_EVERY !== 0) return;
  console.log(JSON.stringify({ event: 'checker_trap', route, has_token: hasToken, ...(count !== undefined ? { count } : {}) }));
};
