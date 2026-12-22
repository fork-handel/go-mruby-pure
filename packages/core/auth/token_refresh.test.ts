import {TokenError} from 'expo-auth-session';
import {disableFakeTimers, enableFakeTimers, flushAllTimers} from '@test/timer_helpers';
import {DeviceEventEmitter} from 'react-native';

import {Events} from '@plaatfm/core/constants';
import {getServerCredentials, setServerCredentials} from '@plaatfm/core/utils/credentials';
import {onRefreshFailed, refreshServerToken} from '@plaatfm/core/auth/token_refresh';
import {refresh} from '@plaatfm/core/utils/oidc';

jest.mock('@plaatfm/core/utils/credentials', () => ({getServerCredentials: jest.fn(), setServerCredentials: jest.fn()}));
jest.mock('@plaatfm/core/auth/shell_auth', () => ({shellAccessToken: jest.fn(async () => null)}));
jest.mock('@plaatfm/core/utils/oidc/client_config', () => ({redirectUri: '', resolveClientId: jest.fn()}));
jest.mock('@plaatfm/core/utils/oidc', () => ({...jest.requireActual('@plaatfm/core/utils/oidc'), refresh: jest.fn()}));
jest.mock('@plaatfm/core/utils/log', () => ({logDebug: jest.fn(), logWarning: jest.fn()}));

const serverUrl = 'https://cloud.example.com';
const rejected = new TokenError({error: 'invalid_grant'} as never);

describe('token refresh', () => {
    const expired = jest.fn();
    let subscription: {remove(): void};

    beforeEach(() => {
        enableFakeTimers();
        jest.clearAllMocks();
        jest.mocked(getServerCredentials).mockResolvedValue({refreshToken: 'r', clientId: 'web'} as never);
        subscription = DeviceEventEmitter.addListener(Events.SESSION_EXPIRED, expired);
    });

    afterEach(() => {
        subscription.remove();
        disableFakeTimers();
    });

    it.each([
        ['a dropped connection', new TypeError('Failed to fetch')],
        ['a proxy error page', new SyntaxError('Unexpected token p in JSON')],
        [
            'a failed user lookup in the IdP',
            new TokenError({error: 'invalid_grant', error_description: 'user not found'} as never),
        ],
        ['an unwell IdP', new TokenError({error: 'temporarily_unavailable'} as never)],
    ])('retries after %s', async (_name, error) => {
        jest.mocked(refresh)
            .mockRejectedValueOnce(error)
            .mockResolvedValueOnce({accessToken: 'new'} as never);

        const token = refreshServerToken(serverUrl);
        await flushAllTimers();

        await expect(token).resolves.toBe('new');
        expect(setServerCredentials).toHaveBeenCalledTimes(1);
    });

    it('ends the session when the IdP keeps saying the user does not exist', async () => {
        const gone = new TokenError({error: 'invalid_grant', error_description: 'user not found'} as never);
        jest.mocked(refresh).mockRejectedValue(gone);

        const failure = refreshServerToken(serverUrl).catch((e: unknown) => e);
        await flushAllTimers();

        expect(await failure).toBe(gone);
        expect(refresh).toHaveBeenCalledTimes(5);
        expect(onRefreshFailed(serverUrl, gone)).toBe(true);
    });

    it('does not retry a rejected refresh token', async () => {
        jest.mocked(refresh).mockRejectedValue(rejected);

        await expect(refreshServerToken(serverUrl)).rejects.toBe(rejected);
        expect(refresh).toHaveBeenCalledTimes(1);
    });

    it('ends the session only when the refresh token was rejected', () => {
        expect(onRefreshFailed(serverUrl, new TypeError('Failed to fetch'))).toBe(false);
        expect(expired).not.toHaveBeenCalled();

        expect(onRefreshFailed(serverUrl, rejected)).toBe(true);
        expect(expired).toHaveBeenCalledWith(serverUrl);
    });

    it('ends the session when there is no refresh token to use', async () => {
        jest.mocked(getServerCredentials).mockResolvedValue({token: 't'} as never);

        const error = await refreshServerToken(serverUrl).catch((e: unknown) => e);
        expect(onRefreshFailed(serverUrl, error)).toBe(true);
    });
});
