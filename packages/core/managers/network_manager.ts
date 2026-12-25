// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {getOrCreateAPIClient, RetryTypes} from '@plaatfm/core/client/network_client';
import {nativeApplicationVersion, nativeBuildVersion} from 'expo-application';
import {modelName, osName, osVersion} from 'expo-device';
import {Alert, DeviceEventEmitter, Platform} from 'react-native';

import {Client} from '@plaatfm/core/client/rest';
import * as ClientConstants from '@plaatfm/core/client/rest/constants';
import ClientError from '@plaatfm/core/client/rest/error';
import {CERTIFICATE_ERRORS} from '@plaatfm/core/constants/network';
import {onAccessTokenRejected, onRefreshFailed, refreshServerToken} from '@plaatfm/core/auth/token_refresh';
import {scheduleTokenRefresh} from '@plaatfm/core/auth/token_timer';
import {toMilliseconds} from '@plaatfm/core/utils/datetime';
import {logDebug, logError} from '@plaatfm/core/utils/log';
import {getCSRFFromCookie} from '@plaatfm/core/utils/security';
import {isErrorWithStatusCode} from '@plaatfm/core/utils/errors';
import {isSecureUrl} from '@plaatfm/core/utils/url';

import type ClientBase from '@plaatfm/core/client/base';
import type {RawClientResponse} from '@plaatfm/core/client/raw_response';

import type {APIClientConfiguration, APIClientErrorEvent, APIClientErrorEventHandler} from '@plaatfm/core/client/network_client';

const CLIENT_CERTIFICATE_IMPORT_ERROR_CODES = [-103, -104, -105, -108];
const CLIENT_CERTIFICATE_MISSING_ERROR_CODE = -200;
const SERVER_CERTIFICATE_INVALID = -299;
const SERVER_TRUST_EVALUATION_FAILED = -298;
let showingServerTrustAlert = false;

class NetworkManagerSingleton {
    private clients: Record<string, Client> = {};
    private vaultRoot: string | null = null;

    private DEFAULT_CONFIG: APIClientConfiguration = {
        headers: {
            'X-Requested-With': 'XMLHttpRequest',
        },
        sessionConfiguration: {
            allowsCellularAccess: true,
            waitsForConnectivity: false,
            httpMaximumConnectionsPerHost: 100,
            cancelRequestsOnUnauthorized: true,
            collectMetrics: true,
        },
        retryPolicyConfiguration: {
            type: RetryTypes.EXPONENTIAL_RETRY,
            retryLimit: 3,
            exponentialBackoffBase: 2,
            exponentialBackoffScale: 0.5,
        },
        requestAdapterConfiguration: {
            bearerAuthTokenResponseHeader: 'token',
            enableSessionAttributes: true,
        },

        // iOS websocket handshake authenticates through the cookie jar
        excludedCookies: Platform.select({android: ['MMAUTHTOKEN']}),
    };

    public init = async (serverCredentials: ServerCredential[]) => {
        logDebug('NetworkManager: Initializing');
        for await (const {serverUrl, token} of serverCredentials) {
            try {
                await this.createClient(serverUrl, token);
            } catch (error) {
                logError('NetworkManager init error', error);
            }
        }
    };

    public invalidateClient = (serverUrl: string) => {
        this.clients[serverUrl]?.invalidate();
        delete this.clients[serverUrl];
    };

    /** Every client marks the resources it parses under `root` as in the vault, now and when created. */
    public setVaultRoot = (root: string | null) => {
        this.vaultRoot = root;
        Object.values(this.clients).forEach((client) => client.setVaultRoot(root));
    };

    /**
     * The raw network-client transport for a server: the registered client's
     * transport if we have one, else a bare client for that origin (public
     * links, signed-out calls). Callers go through the network manager/client
     * instead of importing `getOrCreateAPIClient` or `fetch` themselves.
     */
    public getApiClient = async (serverUrl: string) => {
        const existing = this.clients[serverUrl]?.apiClient;
        if (existing) {
            return existing;
        }
        const {client} = await getOrCreateAPIClient(serverUrl);
        return client;
    };

    /**
     * Open a streaming GET owned by the network manager (SSE). The network
     * client itself is request/response only, so the stream is a fetch here —
     * but headers/credentials stay the client's, and callers don't fetch raw.
     */
    public openStream = (url: string, headers: Record<string, string>, signal?: AbortSignal) =>
        fetch(url, {headers, signal});

    public getClient = (serverUrl: string) => {
        const client = this.clients[serverUrl];
        if (!client) {
            throw new Error(`${serverUrl} client not found`);
        }

        return client;
    };

/**
     * WebDAV extension method request (PROPFIND/MKCOL/MOVE/REPORT/...) for a
     * client's server, via the network client, with the shared 401
     * refresh-retry. `makeInit` is a factory (not a fixed init) so the retry
     * rebuilds headers from the client's current token via
     * `getRequestHeaders` instead of replaying the stale Authorization header
     * that just failed. DAV lives here (not on the REST client) because the
     * network client/manager owns the transport: the native client is patched
     * to send string bodies raw, and the web client is fetch-backed.
     */
    public fetchDavWithRefresh = async (
        client: ClientBase,
        url: string,
        makeInit: () => RequestInit,
        baseUrl = '',
    ): Promise<RawClientResponse> => {
        const tokenRefresher = (client as any).tokenRefresher as (() => Promise<string>) | null;
        const authFailureHandler = (client as any).authFailureHandler as ((error: unknown) => void) | null;
        const toClientEndpoint = (u: string) => {
            const base = client.getBaseUrl().replace(/\/+$/, '');
            return u.startsWith(`${base}/`) ? u.slice(base.length) : u;
        };

        const doRequest = async () => {
            const init = makeInit();
            const method = (init.method || 'GET').toUpperCase();
            const endpoint = toClientEndpoint(url);
            logDebug('fetchDavWithRefresh: requesting', method, endpoint);
            const r = await (client.apiClient as any).request(endpoint, method, {
                headers: (init.headers as Record<string, string>) || undefined,
                body: init.body as any,
            });
            const response: {ok: boolean; code: number; headers: Record<string, string>; data?: unknown} = {
                ok: r.ok,
                code: r.code,
                headers: (r.headers || {}) as Record<string, string>,
                data: r.data,
            };
            logDebug('fetchDavWithRefresh: response', method, response.code, endpoint);
            if (!response.ok) {
                const body = response.data as {message?: string} | undefined;
                logDebug('fetchDavWithRefresh: error body', method, endpoint, response.code, JSON.stringify(response.data)?.slice(0, 500));
                throw new ClientError(baseUrl || client.getBaseUrl(), {
                    message: body?.message || `Response with status code ${response.code}`,
                    status_code: response.code,
                    url,
                    headers: response.headers,
                });
            }
            return {
                ok: response.ok,
                code: response.code,
                headers: response.headers,
                data: response.data,
            } as RawClientResponse;
        };

        try {
            return await doRequest();
        } catch (error) {
            logDebug('fetchDavWithRefresh: caught error', url, isErrorWithStatusCode(error) ? (error as any).status_code : error);
            if (tokenRefresher && isErrorWithStatusCode(error) && error.status_code === 401) {
                let token: string;
                try {
                    token = await tokenRefresher();
                } catch (refreshError) {
                    logDebug('fetchDavWithRefresh: token refresh failed', url, refreshError);
                    authFailureHandler?.(refreshError);
                    throw error;
                }
                if (token) {
                    client.setClientCredentials(token);
                    logDebug('fetchDavWithRefresh: retrying after refresh', url);
                    try {
                        return await doRequest();
                    } catch (retryError) {
                        if (isErrorWithStatusCode(retryError) && retryError.status_code === 401) {
                            (client as any).accessTokenRejectedHandler?.(retryError);
                        }
                        throw retryError;
                    }
                }
            }
            throw error;
        }
    };

    public createClient = async (serverUrl: string, bearerToken?: string, preauthSecret?: string) => {
        const config = await this.buildConfig(serverUrl, preauthSecret);

        try {
            const {client} = await getOrCreateAPIClient(serverUrl, config, this.clientErrorEventHandler);
            const csrfToken = await getCSRFFromCookie(serverUrl);

            const apiClient = new Client(client, serverUrl, bearerToken, csrfToken);

            // OpenCloud access tokens expire in minutes: on a 401 the client
            // refreshes once and retries; only a rejected refresh token ends the session.
            apiClient.setTokenRefresher(() => refreshServerToken(serverUrl));
            apiClient.setAuthFailureHandler((error) => onRefreshFailed(serverUrl, error));
            apiClient.setAccessTokenRejectedHandler((error) => onAccessTokenRejected(serverUrl, error));

            // Renew proactively shortly before expiry (web only; the native
            // half of token_timer is a no-op) instead of waiting for a 401.
            scheduleTokenRefresh(serverUrl);

            apiClient.setVaultRoot(this.vaultRoot);
            this.clients[serverUrl] = apiClient;
        } catch (error) {
            throw new ClientError(serverUrl, {
                message: 'Can’t find this server. Check spelling and URL format.',
                intl: {
                    id: 'apps.error.network.no_server',
                    defaultMessage: 'Can’t find this server. Check spelling and URL format.',
                },
                url: serverUrl,
                details: error,
            });
        }

        return this.clients[serverUrl];
    };

    private buildConfig = async (serverUrl: string, preauthSecret?: string) => {
        const userAgent = `PlaatFM/${nativeApplicationVersion}+${nativeBuildVersion} (${osName}; ${osVersion}; ${modelName})`;
        const headers: Record<string, string> = {
            [ClientConstants.HEADER_USER_AGENT]: userAgent,
            ...(preauthSecret && isSecureUrl(serverUrl)
                ? {[ClientConstants.HEADER_X_MATTERMOST_PREAUTH_SECRET]: preauthSecret}
                : {}),
            ...this.DEFAULT_CONFIG.headers,
        };

        const config: APIClientConfiguration = {
            ...this.DEFAULT_CONFIG,
            sessionConfiguration: {
                ...this.DEFAULT_CONFIG.sessionConfiguration,
                collectMetrics: true,
            },
            headers,
        };

        return config;
    };

    private clientErrorEventHandler: APIClientErrorEventHandler = (event: APIClientErrorEvent) => {
        if (CLIENT_CERTIFICATE_IMPORT_ERROR_CODES.includes(event.errorCode)) {
            DeviceEventEmitter.emit(CERTIFICATE_ERRORS.CLIENT_CERTIFICATE_IMPORT_ERROR, event.serverUrl);
        } else if (CLIENT_CERTIFICATE_MISSING_ERROR_CODE === event.errorCode) {
            DeviceEventEmitter.emit(CERTIFICATE_ERRORS.CLIENT_CERTIFICATE_MISSING, event.serverUrl);
        } else if (SERVER_CERTIFICATE_INVALID === event.errorCode) {
            logDebug('Invalid SSL certificate:', event.errorDescription);
            let hostname = event.serverUrl;
            try {
                hostname = new URL(event.serverUrl).hostname;
            } catch {}
            Alert.alert(
                'Invalid SSL certificate',
                `The certificate for this server is invalid.\nYou might be connecting to a server that is pretending to be “${hostname}” which could put your confidential information at risk.`,
            );
        } else if (SERVER_TRUST_EVALUATION_FAILED === event.errorCode && !showingServerTrustAlert) {
            logDebug('Invalid SSL Pinning:', event.errorDescription);
            showingServerTrustAlert = true;
            Alert.alert('Invalid pinned SSL certificate', event.errorDescription, [
                {
                    text: 'Dismiss',
                    onPress: () => {
                        setTimeout(
                            () => {
                                showingServerTrustAlert = false;
                            },
                            toMilliseconds({hours: 23}),
                        );
                    },
                },
            ]);
        }
    };
}

const NetworkManager = new NetworkManagerSingleton();
export default NetworkManager;
