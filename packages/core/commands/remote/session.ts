// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Alert, DeviceEventEmitter, type AlertButton} from 'react-native';

import {cancelSessionNotification, findSession} from '@plaatfm/core/commands/local/session';
import {loginEntry} from '@plaatfm/core/commands/remote/entry';
import {Database, Events} from '@plaatfm/core/constants';
import {HTTP_UNAUTHORIZED} from '@plaatfm/core/constants/network';
import DatabaseManager from '@plaatfm/core/database/manager';
import EphemeralStore from '@plaatfm/core/store/ephemeral_store';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getServerDisplayName} from '@plaatfm/core/queries/app/servers';
import {getCurrentUserId} from '@plaatfm/core/queries/servers/system';
import {getCurrentUser} from '@plaatfm/core/queries/servers/user';
import {getFullErrorMessage, isErrorWithStatusCode, isErrorWithUrl} from '@plaatfm/core/utils/errors';
import {logDebug, logError, logWarning} from '@plaatfm/core/utils/log';
import {getCSRFFromCookie} from '@plaatfm/core/utils/security';
import {getServerCredentials, removeServerCredentials, setServerCredentials} from '@plaatfm/core/utils/credentials';

import type {Client} from '@plaatfm/core/client/rest';
import type {OidcTokens} from '@plaatfm/core/utils/oidc';

type LogoutOptions = {
    skipServerLogout?: boolean;
    removeServer?: boolean;
    skipEvents?: boolean;
    logoutOnAlert?: boolean;
    skipAlert?: boolean; // Skip showing alert dialog (for automated wipes)
    skipNavigation?: boolean;
};

type LogoutMessageDescriptor = {id: string; defaultMessage: string};

export type LoginActionResponse = {error?: unknown; failed?: boolean};

// No i18n catalog in this app: callers pass no intl shape, so the
// defaultMessage is what shows (mirrors utils/security/alerts).
const logoutMessages: Record<string, LogoutMessageDescriptor> = {
    title: {
        id: 'logout.fail.title',
        defaultMessage: 'Logout not complete',
    },
    bodyForced: {
        id: 'logout.fail.message.forced',
        defaultMessage:
            'We could not log you out of the server. Some data may continue to be accessible to this device once the device goes back online.',
    },
    body: {
        id: 'logout.fail.message',
        defaultMessage:
            'You’re not fully logged out. Some data may continue to be accessible to this device once the device goes back online. What do you want to do?',
    },
    cancel: {
        id: 'logout.fail.cancel',
        defaultMessage: 'Cancel',
    },
    continue: {
        id: 'logout.fail.continue_anyway',
        defaultMessage: 'Continue Anyway',
    },
    ok: {
        id: 'logout.fail.ok',
        defaultMessage: 'OK',
    },
};

const formatLogoutMessage = (intl: unknown, descriptor: LogoutMessageDescriptor): string => {
    const format = (intl as {formatMessage?: (descriptor: LogoutMessageDescriptor) => string} | undefined)
        ?.formatMessage;
    return format?.(descriptor) || descriptor.defaultMessage;
};

export const forceLogoutIfNecessary = async (serverUrl: string, err: unknown) => {
    const database = DatabaseManager.serverDatabases[serverUrl]?.database;
    if (!database) {
        return {error: `${serverUrl} database not found`, logout: false};
    }

    const currentUserId = await getCurrentUserId(database);

    if (
        isErrorWithStatusCode(err) &&
        err.status_code === HTTP_UNAUTHORIZED &&
        isErrorWithUrl(err) &&
        err.url?.indexOf('/login') === -1 &&
        currentUserId
    ) {
        await logout(serverUrl, undefined, {skipServerLogout: true});
        return {error: null, logout: true};
    }

    return {error: null, logout: false};
};

export const fetchSessions = async (serverUrl: string, currentUserId: string) => {
    let client: Client;
    try {
        client = NetworkManager.getClient(serverUrl) as unknown as Client;
    } catch (e) {
        logDebug('error on fetchSessions', getFullErrorMessage(e));
        return undefined;
    }

    try {
        return await (client as any).getSessions?.(currentUserId);
    } catch (error) {
        logDebug('error on fetchSessions', getFullErrorMessage(error));
        await forceLogoutIfNecessary(serverUrl, error);
    }

    return undefined;
};

export const logout = async (
    serverUrl: string,
    intl: unknown,
    {
        skipServerLogout = false,
        removeServer = false,
        skipEvents = false,
        logoutOnAlert = false,
        skipAlert = false,
        skipNavigation = false,
    }: LogoutOptions = {},
) => {
    // Marked before any await: a 401 from the ending session emits its own logout that must not navigate either
    if (skipNavigation) {
        EphemeralStore.setSilentLogout(serverUrl);
    }
    if (!skipServerLogout) {
        let loggedOut = false;
        try {
            const client = NetworkManager.getClient(serverUrl) as any;
            if (typeof client.logout === 'function') {
                await client.logout();
            }
            loggedOut = true;
        } catch (error) {
            // We want to log the user out locally even if server logout failed.
            logDebug('error on logout', getFullErrorMessage(error));
        }

        if (!loggedOut && !skipAlert) {
            const title = formatLogoutMessage(intl, logoutMessages.title);
            const bodyMessage = logoutOnAlert ? logoutMessages.bodyForced : logoutMessages.body;
            const confirmMessage = logoutOnAlert ? logoutMessages.ok : logoutMessages.continue;
            const body = formatLogoutMessage(intl, bodyMessage);
            const cancel = formatLogoutMessage(intl, logoutMessages.cancel);
            const confirm = formatLogoutMessage(intl, confirmMessage);

            const buttons: AlertButton[] = logoutOnAlert ? [] : [{text: cancel, style: 'cancel'}];
            buttons.push({
                text: confirm,
                onPress: logoutOnAlert
                    ? undefined
                    : () => {
                          logout(serverUrl, intl, {
                              skipEvents,
                              removeServer,
                              logoutOnAlert,
                              skipNavigation,
                              skipServerLogout: true,
                          });
                      },
            });
            Alert.alert(title, body, buttons);

            if (!logoutOnAlert) {
                EphemeralStore.clearSilentLogout(serverUrl);
                return {data: false};
            }
        }
    }

    if (!skipEvents) {
        DeviceEventEmitter.emit(Events.SERVER_LOGOUT, {serverUrl, removeServer, skipNavigation});
    }

    return {data: true};
};

export const scheduleSessionNotification = async (_serverUrl: string) => {
    // Session-expiry push notifications are not wired for plaat.fm.
    return {};
};

export const completeSSOLogin = async (
    serverUrl: string,
    serverDisplayName: string,
    serverIdentifier: string,
    client: Client,
    userData?: any,
): Promise<LoginActionResponse> => {
    const database = DatabaseManager.appDatabase?.database;
    if (!database) {
        return {error: 'App database not found', failed: true};
    }

    let userId: string | undefined;
    try {
        const server = await DatabaseManager.createServerDatabase({
            config: {
                dbName: serverUrl,
                serverUrl,
                identifier: serverIdentifier,
                displayName: serverDisplayName,
            },
        });

        const user = userData || (await (client as any).getMe?.());
        userId = user?.id;
        if (!userId) {
            return {error: 'Unable to determine current user', failed: true};
        }

        if (server?.operator && user) {
            await server.operator.handleUsers({users: [user], prepareRecordsOnly: false});
            await server.operator.handleSystem({
                systems: [
                    {
                        id: Database.SYSTEM_IDENTIFIERS.CURRENT_USER_ID,
                        value: user.id,
                    },
                ],
                prepareRecordsOnly: false,
            });
        }
    } catch (error) {
        logError('error on ssoLogin', {serverUrl, error: getFullErrorMessage(error)});
        return {error, failed: true};
    }

    try {
        const {error} = await loginEntry({serverUrl});
        if (error) {
            logError('error on loginEntry', {serverUrl, error: getFullErrorMessage(error)});
            return {error, failed: true};
        }
        await DatabaseManager.setActiveServerDatabase(serverUrl);
        if ((globalThis as {__plaatSession?: (session: unknown) => void}).__plaatSession) {
            void import('@plaatfm/core/managers/shell_bridge')
                .then(({publishSession}) => publishSession(serverUrl))
                .catch(() => undefined);
        }
        return {failed: false};
    } catch (error) {
        logError('error on completeSSOLogin', {serverUrl, error: getFullErrorMessage(error)});
        return {error, failed: true};
    }
};

export const ssoLogin = async (
    serverUrl: string,
    serverDisplayName: string,
    serverIdentifier: string,
    bearerToken: string,
    csrfToken?: string,
): Promise<LoginActionResponse> => {
    const client = NetworkManager.getClient(serverUrl) as any;

    if (typeof client.setClientCredentials === 'function') {
        client.setClientCredentials(bearerToken);
    }
    if (csrfToken && typeof client.setCSRFToken === 'function') {
        client.setCSRFToken(csrfToken);
    }

    return completeSSOLogin(serverUrl, serverDisplayName, serverIdentifier, client);
};

const rollbackServerCredentials = async (serverUrl: string, previous: ServerCredential | null | undefined) => {
    try {
        if (previous?.token) {
            await setServerCredentials(serverUrl, previous.token, {
                refreshToken: previous.refreshToken,
                expiresAt: previous.expiresAt,
                clientId: previous.clientId,
            });
        } else {
            await removeServerCredentials(serverUrl);
        }
    } catch (error) {
        logDebug('error on rollbackServerCredentials', getFullErrorMessage(error));
    }

    try {
        if (previous?.token) {
            // Keep the in-memory client consistent with the restored credentials.
            await NetworkManager.createClient(serverUrl, previous.token);
        } else {
            // Drop the client created with the failed login's token.
            NetworkManager.invalidateClient(serverUrl);
        }
    } catch (error) {
        logDebug('error on rollbackServerCredentials:client', getFullErrorMessage(error));
    }
};

/**
 * Counterpart of mattermost-mobile's `ssoLoginWithCodeExchange`: the browser
 * step (`authorize` in `@plaatfm/core/utils/oidc`, which plays `sso_authentication.tsx`'s
 * part) has produced tokens; persist them, create the server's API client with
 * the access token, and continue through the same `ssoLogin` pipeline.
 *
 * Persisting first matters: the client's 401 handler refreshes from the
 * stored refresh token, and `completeSSOLogin`'s own requests can hit it.
 * On failure we roll back to the previous credentials (or remove the new
 * ones) so a failed sign-in does not leave a broken saved account behind.
 */
export const ssoLoginWithOidcTokens = async (
    serverUrl: string,
    serverDisplayName: string,
    tokens: OidcTokens,
): Promise<LoginActionResponse> => {
    let previous: ServerCredential | null | undefined;
    try {
        previous = await getServerCredentials(serverUrl);
    } catch (e) {
        logError('error on ssoLoginWithOidcTokens', {serverUrl, error: getFullErrorMessage(e)});
        previous = undefined;
    }

    try {
        // Explicit sign-in: allowed to store credentials again for a server
        // whose previous credentials were removed at sign-out.
        await setServerCredentials(
            serverUrl,
            tokens.accessToken,
            {
                refreshToken: tokens.refreshToken,
                expiresAt: tokens.expiresAt,
                clientId: tokens.clientId,
            },
            {allowAfterRemoval: true},
        );
        await NetworkManager.createClient(serverUrl, tokens.accessToken);
    } catch (error) {
        logError('error on ssoLoginWithOidcTokens', {serverUrl, error: getFullErrorMessage(error)});
        await rollbackServerCredentials(serverUrl, previous);
        return {error, failed: true};
    }

    try {
        const result = await ssoLogin(serverUrl, serverDisplayName, '', tokens.accessToken);
        if (result.failed) {
            await rollbackServerCredentials(serverUrl, previous);
        }
        return result;
    } catch (error) {
        logError('error on ssoLoginWithOidcTokens', {serverUrl, error: getFullErrorMessage(error)});
        await rollbackServerCredentials(serverUrl, previous);
        return {error, failed: true};
    }
};
