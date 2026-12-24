import {clearCachedServerCredentials, getServerCredentials, setServerCredentials} from '@plaatfm/core/utils/credentials';
import * as KeyChain from '@plaatfm/core/utils/keychain';

jest.mock('react-native', () => ({Platform: {OS: 'ios'}}));
jest.mock('@plaatfm/core/database/manager', () => ({__esModule: true, default: {getActiveServerUrl: jest.fn(async () => undefined)}}));
jest.mock('@plaatfm/core/managers/shell_bridge', () => ({publishSession: jest.fn(async () => undefined)}));
jest.mock('@plaatfm/core/utils/log', () => ({logDebug: jest.fn(), logWarning: jest.fn()}));

const mockInternet = new Map<string, {username: string; password: string}>();
const mockGeneric = new Map<string, {username: string; password: string}>();

jest.mock('@plaatfm/core/utils/keychain', () => ({
    SECURITY_LEVEL: {SECURE_SOFTWARE: 'SECURE_SOFTWARE'},
    getInternetCredentials: jest.fn(async (server: string) => mockInternet.get(server) ?? false),
    setInternetCredentials: jest.fn(async (server: string, username: string, password: string) => {
        mockInternet.set(server, {username, password});
        return {service: server};
    }),
    getGenericPassword: jest.fn(async ({service}: {service: string}) => mockGeneric.get(service) ?? false),
    setGenericPassword: jest.fn(async (username: string, password: string, {service}: {service: string}) => {
        mockGeneric.set(service, {username, password});
        return {service};
    }),
    resetGenericPassword: jest.fn(async ({service}: {service: string}) => mockGeneric.delete(service)),
}));

describe('server credentials for Mattermost native networking', () => {
    const serverUrl = 'https://cloud.example';

    beforeEach(() => {
        mockInternet.clear();
        mockGeneric.clear();
        clearCachedServerCredentials();
        jest.clearAllMocks();
    });

    test('keeps only the access token in the internet-password value', async () => {
        await setServerCredentials(serverUrl, 'access.token.value', {
            refreshToken: 'refresh-token',
            clientId: 'client-id',
        });

        expect(mockInternet.get(serverUrl)?.password).toBe('access.token.value');
        expect(mockGeneric.get(`oidc-credentials::${serverUrl}`)?.password).toContain('refresh-token');
        expect(await getServerCredentials(serverUrl, {fresh: true})).toMatchObject({
            token: 'access.token.value',
            refreshToken: 'refresh-token',
            clientId: 'client-id',
        });

        await setServerCredentials(serverUrl, 'rotated.token.value');
        expect(mockInternet.get(serverUrl)?.password).toBe('rotated.token.value');
        expect(await getServerCredentials(serverUrl, {fresh: true})).toMatchObject({
            token: 'rotated.token.value',
            refreshToken: 'refresh-token',
            clientId: 'client-id',
        });
    });

    test('migrates a combined entry before the native adapter reads it', async () => {
        mockInternet.set(serverUrl, {
            username: 'access.token.value',
            password: JSON.stringify({token: 'access.token.value', refreshToken: 'refresh-token'}),
        });

        expect(await getServerCredentials(serverUrl, {fresh: true})).toMatchObject({
            token: 'access.token.value',
            refreshToken: 'refresh-token',
        });
        expect(mockInternet.get(serverUrl)?.password).toBe('access.token.value');
        expect(KeyChain.setInternetCredentials).toHaveBeenCalledWith(
            serverUrl,
            'access.token.value',
            'access.token.value',
            expect.any(Object),
        );
    });
});
