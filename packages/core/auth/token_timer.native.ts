/**
 * The native half of the token timer (web gets `token_timer.ts`): there is no
 * timer. A single app process has no other tab to race refresh-token rotation
 * with — the in-flight map in `init/token_refresh.ts` is the whole guard —
 * and the OS suspends JS timers in the background, so renewal stays reactive:
 * the first request after foregrounding 401s, refreshes, and retries.
 */
export function scheduleTokenRefresh(_serverUrl: string, _delayOverrideMs?: number) {}

export function cancelTokenRefresh(_serverUrl: string) {}
