// Adapted from Mattermost Mobile test setup.
import {setGenerator} from '@nozbe/watermelondb/utils/common/randomId';
import {randomUUID} from 'node:crypto';
import mockSafeAreaContext from 'react-native-safe-area-context/jest/mock';

import {mockApiClient} from '../mock_api_client';

import type {RequestOptions} from '@plaatfm/core/client/network_client';

process.env.EXPO_OS = 'ios';

jest.mock('react-native-safe-area-context', () => mockSafeAreaContext);

// The real @mattermost/react-native-network-client registers native modules
// at import and cannot load under Jest (validator ESM crash); like
// Mattermost's test/setup.ts, mock it globally through the shared
// mockApiClient singleton. Suites that need a specific client still mock
// '@plaatfm/core/client/network_client' locally (network_manager.test).
jest.mock('@mattermost/react-native-network-client', () => ({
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
    RetryTypes: {
        EXPONENTIAL_RETRY: 'exponential',
        LINEAR_RETRY: 'linear',
    },
    removeSessionAttributesField: jest.fn(),
    removeSessionAttributesServer: jest.fn(),
    setSessionAttributesEnabled: jest.fn(),
    setSessionAttributesManifest: jest.fn(),
    setSessionAttributesStableValues: jest.fn(),
    upsertSessionAttributesField: jest.fn(),
}));

setGenerator(randomUUID);

// expo-auth-session's makeRedirectUri() runs at import time in
// @/utils/oidc/client_config and crashes under Jest (expo-linking native
// store client unavailable). Suites that load the real NetworkManager pull
// this chain in via @plaatfm/core/auth/token_refresh. TokenError stays a real Error
// subclass: oidc/token-refresh code does instanceof checks on it.
jest.mock('expo-auth-session', () => {
    class TokenError extends Error {
        code?: string;
        description?: string;

        constructor(response: {error?: string; error_description?: string} = {}) {
            super(response.error);
            this.code = response.error;
            this.description = response.error_description;
        }
    }

    return {
        TokenError,
        makeRedirectUri: jest.fn(() => 'acme://oidc-callback'),
        fetchDiscoveryAsync: jest.fn(async () => ({})),
        exchangeCodeAsync: jest.fn(async () => ({})),
        refreshAsync: jest.fn(async () => ({})),
        AuthRequest: jest.fn().mockImplementation(() => ({promptAsync: jest.fn(async () => ({}))})),
        ResponseType: {Code: 'code', Token: 'token'},
    };
});

jest.mock('expo-application', () => ({
    nativeApplicationVersion: '0.0.0',
    nativeBuildVersion: '0',
    applicationName: 'Test',
    applicationId: 'com.test.app',
}));

jest.mock('@preeternal/react-native-cookie-manager', () => ({
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    openURL: jest.fn(),
    getInitialURL: jest.fn(),
    clearAll: jest.fn(),
    get: () =>
        Promise.resolve({
            res: {
                MMCSRF: {
                    value: 'the cookie',
                },
            },
        }),
}));

jest.mock('expo-device', () => ({
    deviceName: 'Device',
    modelName: 'Model',
    osName: 'iOS',
    osVersion: '18.0',
    isRootedExperimentalAsync: jest.fn().mockResolvedValue(false),
}));

// The EMM TurboModule does not exist under Jest: `src/utils/emm` is mocked
// globally (tests that exercise it override this with their own factory).
jest.mock('@plaatfm/core/utils/emm', () => ({
    __esModule: true,
    AuthenticationOutcome: {
        Failed: 'E_AUTH_FAILED',
        Cancelled: 'E_CANCELLED',
        Indeterminate: 'E_INDETERMINATE',
    },
    default: {
        isDeviceSecured: jest.fn().mockResolvedValue(true),
        authenticate: jest.fn().mockResolvedValue(true),
        deviceSecureWith: jest.fn().mockResolvedValue({face: true, fingerprint: false, passcode: false}),
        addListener: jest.fn(() => ({remove: jest.fn()})),
        getManagedConfig: jest.fn(() => ({})),
        enableBlurScreen: jest.fn(),
        applyBlurEffect: jest.fn(),
        removeBlurEffect: jest.fn(),
        exitApp: jest.fn(),
        openSecuritySettings: jest.fn(),
        setAppGroupId: jest.fn(),
    },
}));

jest.mock('expo-constants', () => ({
    __esModule: true,
    default: {
        expoConfig: {},
        manifest: {},
        appOwnership: 'standalone',
    },
}));

// react-native-keychain registers a TurboModule at import ("RNKeychainManager
// could not be found" under jest). An in-memory keychain with the calls
// src/utils/keychain re-exports, so init/credentials and everything that
// imports it can run in tests.
jest.mock('react-native-keychain', () => {
    const store = new Map<string, {username: string; password: string}>();
    return {
        SECURITY_LEVEL: {ANY: 'ANY', SECURE_SOFTWARE: 'SECURE_SOFTWARE', SECURE_HARDWARE: 'SECURE_HARDWARE'},
        setInternetCredentials: jest.fn(async (server: string, username: string, password: string) => {
            store.set(server, {username, password});
            return {service: server, storage: 'mock'};
        }),
        getInternetCredentials: jest.fn(async (server: string) => {
            const entry = store.get(server);
            return entry ? {server, service: server, storage: 'mock', ...entry} : false;
        }),
        resetInternetCredentials: jest.fn(async ({server}: {server: string}) => {
            store.delete(server);
        }),
        getAllInternetCredentialServers: jest.fn(async () => [...store.keys()]),
        getAllGenericPasswordServices: jest.fn(async () => [...store.keys()]),
    };
});

// Loaded as a module, not as a __mocks__ manual mock: Jest registers a manual mock only once it has
// loaded, so a module reached from the mock's own imports (operator handlers → queries) that imports
// @/database/manager would get a second, empty DatabaseManager.
jest.mock('@plaatfm/core/database/manager', () => jest.requireActual('@plaatfm/core/database/manager/__mocks__'));

jest.mock('react-native-permissions', () => require('react-native-permissions/mock'));

// Native module: no launch arguments outside a Detox launch.
jest.mock('react-native-launch-arguments', () => ({LaunchArguments: {value: () => ({})}}));

jest.mock('expo-web-browser', () => ({
    openAuthSessionAsync: jest.fn().mockResolvedValue({
        type: 'success',
        url: 'plaatfm://callback',
    }),
}));

// Mattermost's setup replaces react-native's Alert with a jest.fn so tests can
// assert on prompts without a spy (spies are undone by restoreAllMocks).
jest.mock('react-native/Libraries/Alert/Alert', () => ({
    __esModule: true,
    default: {alert: jest.fn()},
}));
