import {DeviceEventEmitter} from 'react-native';

import {Events} from '@plaatfm/core/constants';
import {getServerCredentials, setServerCredentials} from '@plaatfm/core/utils/credentials';
import {shellAccessToken} from '@plaatfm/core/auth/shell_auth';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug, logWarning} from '@plaatfm/core/utils/log';
import {isRefreshTokenRejected, isUserLookupFailure, refresh} from '@plaatfm/core/utils/oidc';

// OpenCloud access tokens live 5 minutes; mattermost-mobile's session tokens
// don't expire, so it has no counterpart to this. The REST client calls
// `refreshServerToken` on a 401 (`Client.setTokenRefresher`) and retries the
// request once with the token it returns.

/** The stored credential cannot be refreshed at all: only signing in again helps. */
class NoRefreshTokenError extends Error {}

const isSessionOver = (error: unknown) => error instanceof NoRefreshTokenError || isRefreshTokenRejected(error);

const inFlight = new Map<string, Promise<string>>();

const MAX_ATTEMPTS = 5;
const BASE_DELAY_MS = 1000;

async function refreshOnce(serverUrl: string): Promise<string> {
    // In the GTK shell the refresh token lives in the shell, not in this page.
    const shellToken = await shellAccessToken(serverUrl);
    if (shellToken) {
        logDebug('token refreshed by the shell for', serverUrl);
        return shellToken;
    }

    // Re-read the credential on every attempt, bypassing this process's cache:
    // refresh tokens rotate, so a retry must not spend the token an earlier
    // attempt — or another tab sharing the store — already spent.
    for (let attempt = 0; ; attempt++) {
        const credential = await getServerCredentials(serverUrl, {fresh: true});
        if (!credential?.refreshToken || !credential.clientId) {
            throw new NoRefreshTokenError('no refresh token stored for this server');
        }
        try {
            const tokens = await refresh(serverUrl, credential.clientId, credential.refreshToken);
            await setServerCredentials(serverUrl, tokens.accessToken, {
                refreshToken: tokens.refreshToken,
                expiresAt: tokens.expiresAt,
                clientId: tokens.clientId,
            });
            logDebug('token refreshed for', serverUrl);
            return tokens.accessToken;
        } catch (error) {
            // A dead connection (device just woke) is worth retrying; a
            // rejected refresh token is not.
            if ((isSessionOver(error) && !isUserLookupFailure(error)) || attempt === MAX_ATTEMPTS - 1) {
                throw error;
            }
            await new Promise((resolve) => setTimeout(resolve, BASE_DELAY_MS * 2 ** attempt));
        }
    }
}

/**
 * Single-flight per server: refresh tokens rotate, so two concurrent 401s
 * must share one refresh rather than spend the same refresh token twice.
 */
export function refreshServerToken(serverUrl: string): Promise<string> {
    let pending = inFlight.get(serverUrl);
    if (!pending) {
        pending = refreshOnce(serverUrl).finally(() => inFlight.delete(serverUrl));
        inFlight.set(serverUrl, pending);
    }
    return pending;
}

/**
 * A refresh failed. If the refresh token itself was rejected, end the session
 * the mattermost way. Otherwise the server is only unreachable: keep the session,
 * and the next request tries again.
 */
export function onRefreshFailed(serverUrl: string, error: unknown): boolean {
    if (!isSessionOver(error)) {
        logWarning('token refresh failed, keeping the session for', serverUrl, getFullErrorMessage(error));
        return false;
    }
    logWarning('token refresh failed; ending session for', serverUrl);
    DeviceEventEmitter.emit(Events.SESSION_EXPIRED, serverUrl);
    return true;
}

/**
 * A freshly refreshed access token was still rejected (401 on the retry):
 * the session is dead even though the refresh itself succeeded (revoked
 * session, deleted user). End it unconditionally — unlike `onRefreshFailed`,
 * there is no "server merely unreachable" reading of a 401 to a new token.
 */
export function onAccessTokenRejected(serverUrl: string, error: unknown): boolean {
    logWarning('access token rejected after refresh; ending session for', serverUrl, getFullErrorMessage(error));
    DeviceEventEmitter.emit(Events.SESSION_EXPIRED, serverUrl);
    return true;
}
