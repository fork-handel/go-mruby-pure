import {LaunchArguments} from 'react-native-launch-arguments';

import {ssoLoginWithOidcTokens} from '@plaatfm/core/commands/remote/session';
import {logError} from '@plaatfm/core/utils/log';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';

/** What the Detox runner passes (test/e2e/detox/test/e2e/support/app.ts `login`): Detox launchArgs are strings. */
type E2ELaunchArgs = {
    e2eServer?: string;
    e2eAccessToken?: string;
    e2eRefreshToken?: string;
    e2eExpiresAt?: string;
    e2eClientId?: string;
};

/**
 * End-to-end sign-in (debug builds only): Detox cannot drive the system browser sheet the OIDC
 * sign-in opens, so the runner gets the tokens itself and launches the app with them. They are
 * stored exactly as `sso.tsx` stores the tokens `authorize()` returns.
 */
export async function signInFromLaunchArgs(): Promise<void> {
    if (!__DEV__) return;
    const args = LaunchArguments.value<E2ELaunchArgs>();
    if (!args.e2eServer || !args.e2eAccessToken) return;
    const serverUrl = args.e2eServer.replace(/\/+$/, '');
    const {error, failed} = await ssoLoginWithOidcTokens(serverUrl, new URL(serverUrl).host, {
        accessToken: args.e2eAccessToken,
        refreshToken: args.e2eRefreshToken,
        expiresAt: Number(args.e2eExpiresAt) || Date.now() + 300_000,
        clientId: args.e2eClientId ?? 'web',
    });
    if (failed) logError('signInFromLaunchArgs', getFullErrorMessage(error));
}
