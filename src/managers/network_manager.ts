// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {getOrCreateAPIClient, RetryTypes} from '@/client/network_client';
import {nativeApplicationVersion, nativeBuildVersion} from 'expo-application';
import {modelName, osName, osVersion} from 'expo-device';
import {Alert, DeviceEventEmitter, Platform} from 'react-native';

import {Client} from '@/api/rest';
import * as ClientConstants from '@/api/rest/constants';
import ClientError from '@/api/rest/error';
import {CERTIFICATE_ERRORS} from '@/constants/network';
import {onRefreshFailed, refreshServerToken} from '@/init/token_refresh';
import {scheduleTokenRefresh} from '@/init/token_timer';
import {toMilliseconds} from '@/utils/datetime';
import {logDebug, logError} from '@/utils/log';
import {getCSRFFromCookie} from '@/utils/security';
import {isSecureUrl} from '@/utils/url';

import type {APIClientConfiguration, APIClientErrorEvent, APIClientErrorEventHandler} from '@/client/network_client';

const CLIENT_CERTIFICATE_IMPORT_ERROR_CODES = [-103, -104, -105, -108];
const CLIENT_CERTIFICATE_MISSING_ERROR_CODE = -200;
const SERVER_CERTIFICATE_INVALID = -299;
const SERVER_TRUST_EVALUATION_FAILED = -298;
let showingServerTrustAlert = false;

class NetworkManagerSingleton {
    private clients: Record<string, Client> = {};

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

    public getClient = (serverUrl: string) => {
        const client = this.clients[serverUrl];
        if (!client) {
            throw new Error(`${serverUrl} client not found`);
        }

        return client;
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

            // Renew proactively shortly before expiry (web only; the native
            // half of token_timer is a no-op) instead of waiting for a 401.
            scheduleTokenRefresh(serverUrl);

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
