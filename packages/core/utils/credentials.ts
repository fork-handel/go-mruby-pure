// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Platform} from 'react-native';
import * as KeyChain from '@plaatfm/core/utils/keychain';

import {KEYCHAIN_ACCESS_GROUP} from '@plaatfm/core/constants';
import DatabaseManager from '@plaatfm/core/database/manager';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug, logWarning} from '@plaatfm/core/utils/log';

type OidcCredentialFields = Pick<ServerCredential, 'refreshToken' | 'expiresAt' | 'clientId'>;

// Mattermost's native BearerAuthenticationAdapter reads the internet-password
// value directly as the access token. OIDC data belongs in a separate item.
const OIDC_SERVICE_PREFIX = 'oidc-credentials::';
const oidcOptions = (serverUrl: string) => ({
    service: `${OIDC_SERVICE_PREFIX}${serverUrl}`,
    accessGroup: getKeychainAccessGroup(),
});

const readOidcFields = async (serverUrl: string): Promise<OidcCredentialFields> => {
    const stored = await KeyChain.getGenericPassword(oidcOptions(serverUrl));
    if (!stored) return {};
    try {
        return JSON.parse(stored.password) as OidcCredentialFields;
    } catch {
        return {};
    }
};

const writeOidcFields = async (serverUrl: string, fields: OidcCredentialFields) => {
    if (!fields.refreshToken && !fields.expiresAt && !fields.clientId) {
        await KeyChain.resetGenericPassword(oidcOptions(serverUrl));
        return;
    }
    const stored = await KeyChain.setGenericPassword(serverUrl, JSON.stringify(fields), {
        ...oidcOptions(serverUrl),
        securityLevel: KeyChain.SECURITY_LEVEL.SECURE_SOFTWARE,
    });
    if (stored === false) throw new Error('failed to store OIDC credentials');
};

let cachedServerCredentials: ServerCredential[] | undefined;
let cachedKeychainAccessGroup: string | undefined;
// Credentials removed while `getAllServerCredentials()` is reading from the
// keychain (cache still undefined). An in-flight read must not resurrect them.
const pendingCredentialRemovals = new Set<string>();
let getAllServerCredentialsInFlight: Promise<ServerCredential[]> | undefined;

const getKeychainAccessGroup = () => {
    // Shared with the file-provider/action/share extensions (targets/*/Session.swift).
    if (Platform.OS !== 'ios') {
        return undefined;
    }

    if (cachedKeychainAccessGroup === undefined) {
        cachedKeychainAccessGroup = KEYCHAIN_ACCESS_GROUP;
    }

    return cachedKeychainAccessGroup;
};

export const clearCachedServerCredentials = () => {
    cachedServerCredentials = undefined;
    pendingCredentialRemovals.clear();
};

const replaceCachedCredential = (serverUrl: string, credential: ServerCredential | null) => {
    if (credential) {
        pendingCredentialRemovals.delete(serverUrl);
    } else {
        pendingCredentialRemovals.add(serverUrl);
    }

    if (cachedServerCredentials === undefined) {
        return;
    }

    const rest = cachedServerCredentials.filter((c) => c.serverUrl !== serverUrl);
    cachedServerCredentials = credential ? [...rest, credential] : rest;
};

const getAllKeychainServerUrls = async (): Promise<string[]> => {
    if (Platform.OS === 'ios') {
        return KeyChain.getAllInternetCredentialServers();
    }

    const services = await KeyChain.getAllGenericPasswordServices();
    return services.filter((service) => service && !service.startsWith(OIDC_SERVICE_PREFIX));
};

export const getAllServerCredentials = async (knownServerUrls?: string[]): Promise<ServerCredential[]> => {
    if (cachedServerCredentials !== undefined) {
        return cachedServerCredentials.map((c) => ({...c}));
    }

    if (getAllServerCredentialsInFlight) {
        return getAllServerCredentialsInFlight.then((credentials) => credentials.map((c) => ({...c})));
    }

    getAllServerCredentialsInFlight = (async () => {
        let serverUrls: string[];
        if (knownServerUrls?.length) {
            serverUrls = knownServerUrls;
        } else {
            serverUrls = await getAllKeychainServerUrls();
        }

        const serverCredentials = (
            await Promise.all(serverUrls.map((serverUrl) => getServerCredentials(serverUrl)))
        ).filter((credential): credential is ServerCredential => Boolean(credential));

        // A removal may have happened while we were reading from the keychain.
        // Do not resurrect a removed server, and do not overwrite a cache that
        // a concurrent set/remove already populated. Tombstones for removed
        // servers stay in place until an explicit sign-in clears them.
        if (cachedServerCredentials === undefined) {
            cachedServerCredentials = serverCredentials.filter((c) => !pendingCredentialRemovals.has(c.serverUrl));
        }

        return (cachedServerCredentials || []).map((c) => ({...c}));
    })();

    try {
        return await getAllServerCredentialsInFlight;
    } finally {
        getAllServerCredentialsInFlight = undefined;
    }
};

/**
 * The DB-marked active server URL. Intentionally does NOT fall back to an
 * arbitrary keychain credential: "has stored credentials" is not the same as
 * "is the active logged-in session" and the fallback can misroute shell-session
 * publishes / active-credential removal.
 */
export const getActiveServerUrl = async () => {
    return (await DatabaseManager.getActiveServerUrl()) || undefined;
};

/** Read the old combined entry so it can be migrated to Mattermost's token format. */
const decodeSecret = (secret: string): {token: string} & OidcCredentialFields => {
    if (secret.startsWith('{')) {
        try {
            const parsed = JSON.parse(secret) as {token?: string} & OidcCredentialFields;
            if (typeof parsed.token === 'string') {
                return {
                    token: parsed.token,
                    refreshToken: parsed.refreshToken,
                    expiresAt: parsed.expiresAt,
                    clientId: parsed.clientId,
                };
            }
        } catch {
            // not JSON: a bare token
        }
    }
    return {token: secret};
};

/**
 * Stores the access token for a server. OIDC fields not passed are kept from
 * the existing entry, so the API client re-persisting a token it was handed
 * (`ClientTracking.setClientCredentials`) never drops the refresh token.
 */
export const setServerCredentials = async (
    serverUrl: string,
    token: string,
    oidc?: OidcCredentialFields,
    options?: {allowAfterRemoval?: boolean},
) => {
    if (!(serverUrl && token)) {
        logDebug('setServerCredentials: skipped, missing serverUrl or token');
        return;
    }

    // A removed server stays removed until an explicit sign-in stores new
    // credentials (`allowAfterRemoval`). Ambient writes -- an OIDC refresh
    // completing after sign-out, or the API client's credential tracking --
    // must not resurrect it (spec 10.5: after sign-out, a protected location
    // is not reachable). Mattermost-mobile has no expiring-token refresh, so
    // this tombstone check is plaat.fm's extension of its credential cache.
    const isRemoved = () => pendingCredentialRemovals.has(serverUrl);
    if (isRemoved() && !options?.allowAfterRemoval) {
        logDebug('setServerCredentials: skipped, credentials were removed for', serverUrl);
        return;
    }

    try {
        const existing = await getServerCredentials(serverUrl);
        if (isRemoved() && !options?.allowAfterRemoval) {
            logDebug('setServerCredentials: skipped, credentials were removed for', serverUrl);
            return;
        }
        const fields: OidcCredentialFields = {
            refreshToken: oidc?.refreshToken ?? existing?.refreshToken,
            expiresAt: oidc?.expiresAt ?? existing?.expiresAt,
            clientId: oidc?.clientId ?? existing?.clientId,
        };

        await writeOidcFields(serverUrl, fields);
        const stored = await KeyChain.setInternetCredentials(serverUrl, token, token, {
            accessGroup: getKeychainAccessGroup(),
            securityLevel: KeyChain.SECURITY_LEVEL.SECURE_SOFTWARE,
        });
        if (stored === false) {
            throw new Error('failed to store credentials');
        }

        // Removal may have landed while the (native) keychain write was in
        // flight; undo the write instead of resurrecting the server.
        if (isRemoved() && !options?.allowAfterRemoval) {
            await KeyChain.resetInternetCredentials({server: serverUrl, accessGroup: getKeychainAccessGroup()});
            await KeyChain.resetGenericPassword(oidcOptions(serverUrl));
            return;
        }

        replaceCachedCredential(serverUrl, {serverUrl, userId: token, token, ...fields});

        // Keep the GTK shell's MCP gateway in sync (specs/02 R2). Only publish
        // when this server is the active one; a background token refresh must
        // not replace the active shell session. Dynamic import avoids a cycle:
        // shell_bridge reads credentials from this module.
        if ((globalThis as {__plaatSession?: (session: unknown) => void}).__plaatSession) {
            void import('@plaatfm/core/managers/shell_bridge')
                .then(async ({publishSession}) => {
                    const active = await getActiveServerUrl();
                    if (active === serverUrl) {
                        await publishSession(serverUrl);
                    }
                })
                .catch(() => undefined);
        }
    } catch (e) {
        logWarning('setServerCredentials: could not set credentials', getFullErrorMessage(e));
        throw e;
    }
};

export const removeServerCredentials = async (serverUrl: string) => {
    await KeyChain.resetInternetCredentials({server: serverUrl, accessGroup: getKeychainAccessGroup()});
    await KeyChain.resetGenericPassword(oidcOptions(serverUrl));
    replaceCachedCredential(serverUrl, null);

    // Keep the GTK shell's MCP gateway in sync (specs/02 R2). Only clear the
    // published session when the removed server is the active one; forgetting a
    // non-active saved account must not log out the active shell session.
    if ((globalThis as {__plaatSession?: (session: unknown) => void}).__plaatSession) {
        void import('@plaatfm/core/managers/shell_bridge')
            .then(async ({publishSession}) => {
                const active = await getActiveServerUrl();
                if (!active || active === serverUrl) {
                    await publishSession(active || serverUrl);
                }
            })
            .catch(() => undefined);
    }
};

export const removeActiveServerCredentials = async () => {
    const serverUrl = await getActiveServerUrl();
    if (serverUrl) {
        await removeServerCredentials(serverUrl);
    }
};

export const getServerCredentials = async (
    serverUrl: string,
    // Skip the in-memory cache and re-read the store: on web another tab may
    // have rotated the refresh token since this process cached it, and the
    // cached (spent) token would be rejected. Tombstones still apply.
    options?: {fresh?: boolean},
): Promise<ServerCredential | null> => {
    const cached = options?.fresh ? undefined : cachedServerCredentials?.find((c) => c.serverUrl === serverUrl);
    if (cached) {
        return {...cached};
    }

    if (pendingCredentialRemovals.has(serverUrl)) {
        return null;
    }

    try {
        const credentials = await KeyChain.getInternetCredentials(serverUrl, {accessGroup: getKeychainAccessGroup()});

        if (!credentials) {
            return null;
        }

        const parts = credentials.username.split(',');
        const userId = parts[parts.length - 1];
        const {token, ...legacyOidc} = decodeSecret(credentials.password);
        const oidc = credentials.password.startsWith('{') ? legacyOidc : await readOidcFields(serverUrl);

        if (!token || token === 'undefined') {
            return null;
        }

        if (credentials.password !== token) {
            await writeOidcFields(serverUrl, oidc);
            const stored = await KeyChain.setInternetCredentials(serverUrl, token, token, {
                accessGroup: getKeychainAccessGroup(),
                securityLevel: KeyChain.SECURITY_LEVEL.SECURE_SOFTWARE,
            });
            if (stored === false) throw new Error('failed to migrate credentials');
        }

        return {
            serverUrl,
            userId,
            token,
            ...oidc,
        };
    } catch (e) {
        return null;
    }
};
