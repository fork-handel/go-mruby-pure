// The token timer: proactively renew the access token shortly before it
// expires, instead of waiting for a request to 401. Web only — the multi-tab
// refresh-token rotation race it mitigates needs several JS processes sharing
// one credential store (localStorage, see utils/keychain/index.web.ts); native
// has a single process whose in-flight map (init/token_refresh.ts) suffices,
// and the OS suspends timers in the background there anyway. Native gets the
// no-op half in token_timer.native.ts; the GTK shell owns refreshing itself,
// so this also stands down when hosted by it.
//
// The callback re-reads the credential before spending it: another tab may
// already have rotated the refresh token (and stored the new one), in which
// case there is nothing to do yet — re-arm for the new expiry instead.
import {Platform} from 'react-native';

import {getServerCredentials} from '@plaatfm/core/utils/credentials';
import {isShellHost} from '@plaatfm/core/auth/shell_auth';
import {onRefreshFailed, refreshServerToken} from '@plaatfm/core/auth/token_refresh';
import {logDebug} from '@plaatfm/core/utils/log';

/** Renew this long before the access token expires. */
const THRESHOLD_MS = 30_000;
/** Re-check delay after a transient renewal failure kept the session. */
const RETRY_MS = 5_000;

const timers = new Map<string, ReturnType<typeof setTimeout>>();

export function cancelTokenRefresh(serverUrl: string) {
    const timer = timers.get(serverUrl);
    if (timer) {
        clearTimeout(timer);
        timers.delete(serverUrl);
    }
}

/**
 * Arm (or re-arm) the renewal timer for a server from its stored credential.
 * No-op off-web, under the GTK shell, and when no refresh token is stored.
 */
export function scheduleTokenRefresh(serverUrl: string, delayOverrideMs?: number) {
    cancelTokenRefresh(serverUrl);
    if (Platform.OS !== 'web' || isShellHost()) {
        return;
    }
    void (async () => {
        const credential = await getServerCredentials(serverUrl, {fresh: true}).catch(() => null);
        if (!credential?.refreshToken || !credential.expiresAt) {
            return;
        }
        const delay = delayOverrideMs ?? Math.max(0, credential.expiresAt - Date.now() - THRESHOLD_MS);
        timers.set(
            serverUrl,
            setTimeout(() => void fire(serverUrl), delay),
        );
        logDebug('token timer armed for', serverUrl, 'in', Math.round(delay / 1000), 's');
    })();
}

async function fire(serverUrl: string) {
    timers.delete(serverUrl);
    const credential = await getServerCredentials(serverUrl, {fresh: true}).catch(() => null);
    if (!credential) {
        return;
    }
    // Another tab renewed first and stored a new expiry: wait for that one.
    if (credential.expiresAt && credential.expiresAt - Date.now() > THRESHOLD_MS) {
        scheduleTokenRefresh(serverUrl);
        return;
    }
    try {
        await refreshServerToken(serverUrl);
    } catch (error) {
        // Session over: onRefreshFailed ends it. Kept session (transient):
        // check again shortly rather than waiting for the next 401.
        if (!onRefreshFailed(serverUrl, error)) {
            scheduleTokenRefresh(serverUrl, RETRY_MS);
        }
        return;
    }
    scheduleTokenRefresh(serverUrl);
}
