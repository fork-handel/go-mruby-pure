// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {getOrCreateAPIClient} from '@plaatfm/core/client/network_client';

import * as ClientConstants from '@plaatfm/core/client/rest/constants';

import NetworkManager from '@plaatfm/core/managers/network_manager';
import {mockApiClient} from '@test/mock_api_client';
import {getLastCall} from '@test/mock_helpers';

import type {RequestOptions} from '@plaatfm/core/client/network_client';

jest.mock('@plaatfm/core/client/network_client', () => ({
    getOrCreateAPIClient: jest.fn((serverUrl: string) =>
        Promise.resolve({
            client: {
                baseUrl: serverUrl,
                get: (url: string, options?: RequestOptions) => mockApiClient.get(`${serverUrl}${url}`, options),
                post: (url: string, options?: RequestOptions) => mockApiClient.post(`${serverUrl}${url}`, options),
                invalidate: jest.fn(),
            },
        }),
    ),
    RetryTypes: {},
}));

// NetworkManager wires 401 refresh from token_refresh, which pulls in the OIDC
// browser stack (expo-auth-session → expo → expo-asset). None of it is under
// test here, and loading it needs a real native runtime.
jest.mock('@plaatfm/core/utils/oidc', () => ({
    refresh: jest.fn(),
    isRefreshTokenRejected: jest.fn(),
    isUserLookupFailure: jest.fn(),
}));

jest.mock('react-native', () => ({
    Platform: {
        OS: 'ios',
        select: jest.fn((dict: any) => dict?.ios ?? dict?.default),
    },
    Alert: {alert: jest.fn()},
    NativeModules: {},
    DeviceEventEmitter: {addListener: jest.fn(), emit: jest.fn()},
}));

describe('NetworkManager.createClient', () => {
    it('uses Mattermost native session and request adapter settings', async () => {
        await NetworkManager.createClient('https://example.com', 'token');

        const config = getLastCall(jest.mocked(getOrCreateAPIClient))[1];
        expect(config?.sessionConfiguration).toEqual({
            allowsCellularAccess: true,
            waitsForConnectivity: false,
            httpMaximumConnectionsPerHost: 100,
            cancelRequestsOnUnauthorized: true,
            collectMetrics: true,
        });
        expect(config?.retryPolicyConfiguration).toMatchObject({
            retryLimit: 3,
            exponentialBackoffBase: 2,
            exponentialBackoffScale: 0.5,
        });
        expect(config?.requestAdapterConfiguration).toEqual({
            bearerAuthTokenResponseHeader: 'token',
            enableSessionAttributes: true,
        });
    });

    it('should send the preauth secret header for an https server', async () => {
        await NetworkManager.createClient('https://example.com', 'token', 'secret');

        const config = getLastCall(jest.mocked(getOrCreateAPIClient))[1];
        expect(config?.headers?.[ClientConstants.HEADER_X_MATTERMOST_PREAUTH_SECRET]).toBe('secret');
    });

    it('should not send the preauth secret header for an http server', async () => {
        await NetworkManager.createClient('http://example.com', 'token', 'secret');

        const config = getLastCall(jest.mocked(getOrCreateAPIClient))[1];
        expect(config?.headers).not.toHaveProperty(ClientConstants.HEADER_X_MATTERMOST_PREAUTH_SECRET);
    });

    it.each([
        ['android', ['MMAUTHTOKEN']],
        ['ios', undefined],
    ] as const)('should set excludedCookies on %s to %p', async (os, expected) => {
        jest.resetModules();
        const {Platform} = require('react-native');
        const {getOrCreateAPIClient: getClient} =
            require('@plaatfm/core/client/network_client') as typeof import('@plaatfm/core/client/network_client');
        jest.mocked(Platform.select).mockImplementation((dict: Record<string, unknown>) => dict[os]);
        const PlatformNetworkManager = require('./network_manager').default;

        await PlatformNetworkManager.createClient('https://example.com', 'token');

        expect(getLastCall(jest.mocked(getClient))[1]?.excludedCookies).toEqual(expected);
    });
});
