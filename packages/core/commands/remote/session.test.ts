import {Alert, DeviceEventEmitter} from 'react-native';

import {SYSTEM_IDENTIFIERS} from '@plaatfm/core/constants/database';
import {Events} from '@plaatfm/core/constants';
import DatabaseManager from '@plaatfm/core/database/manager';
import TestHelper from '@test/test_helper';
import {removeServerCredentials, setServerCredentials} from '@plaatfm/core/utils/credentials';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getUserById} from '@plaatfm/core/queries/servers/user';
import {getFullErrorMessage, isErrorWithStatusCode, isErrorWithUrl} from '@plaatfm/core/utils/errors';
import {getFirstCall} from '@test/mock_helpers';

import {logDebug} from '@plaatfm/core/utils/log';

import {loginEntry} from '@plaatfm/core/commands/remote/entry';
import {
    completeSSOLogin,
    fetchSessions,
    forceLogoutIfNecessary,
    logout,
    scheduleSessionNotification,
    ssoLogin,
    ssoLoginWithOidcTokens,
} from '@plaatfm/core/commands/remote/session';

jest.mock('@plaatfm/core/utils/log');
jest.mock('@plaatfm/core/utils/errors');
jest.mock('@plaatfm/core/utils/credentials', () => ({
    getServerCredentials: jest.fn(async () => null),
    removeServerCredentials: jest.fn(async () => undefined),
    setServerCredentials: jest.fn(async () => undefined),
}));
jest.mock('@plaatfm/core/commands/remote/entry', () => ({
    loginEntry: jest.fn(async () => ({})),
    fetchAppEntryData: jest.fn(async () => ({})),
}));
jest.mock('@plaatfm/core/commands/local/session', () => ({}));
jest.mock('@plaatfm/core/store/ephemeral_store', () => ({
    __esModule: true,
    default: {setSilentLogout: jest.fn(), clearSilentLogout: jest.fn(), isSilentLogout: jest.fn(() => false)},
}));

const serverUrl = 'https://cloud.example';
const tokens = {
    accessToken: 'new-access',
    refreshToken: 'new-refresh',
    expiresAt: 9999999999,
    clientId: 'plaat-fm-web',
};
const user = TestHelper.fakeUser({id: 'u1', onPremisesSamAccountName: 'alice', displayName: 'Alice'});

const mockClient = {
    getSessions: jest.fn(),
    logout: jest.fn(),
    getMe: jest.fn(),
    setClientCredentials: jest.fn(),
    setCSRFToken: jest.fn(),
};

beforeAll(() => {
    // @ts-ignore
    NetworkManager.getClient = () => mockClient;
    // @ts-ignore
    NetworkManager.createClient = jest.fn(async () => mockClient);
    // @ts-ignore
    NetworkManager.invalidateClient = jest.fn();
});

beforeEach(async () => {
    jest.clearAllMocks();
    await DatabaseManager.init([serverUrl]);
});

afterEach(async () => {
    await DatabaseManager.destroyServerDatabase(serverUrl);
});

describe('forceLogoutIfNecessary', () => {
    test('forceLogoutIfNecessary', async () => {
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        await operator.handleSystem({
            systems: [{id: SYSTEM_IDENTIFIERS.CURRENT_USER_ID, value: 'u1'}],
            prepareRecordsOnly: false,
        });
        (isErrorWithStatusCode as unknown as jest.Mock).mockReturnValue(true);
        (isErrorWithUrl as unknown as jest.Mock).mockReturnValue(true);
        const emitSpy = jest.spyOn(DeviceEventEmitter, 'emit');

        const result = await forceLogoutIfNecessary(serverUrl, {
            status_code: 401,
            url: 'https://cloud.example/api/v4/users/me',
        });

        expect(result).toEqual({error: null, logout: true});
        expect(emitSpy).toHaveBeenCalledWith(Events.SERVER_LOGOUT, expect.objectContaining({serverUrl}));
    });

    it('should not log out for a non-401 error', async () => {
        const result = await forceLogoutIfNecessary(serverUrl, new Error('boom'));

        expect(result).toEqual({error: null, logout: false});
    });
});

describe('fetchSessions', () => {
    test('fetchSessions', async () => {
        mockClient.getSessions.mockResolvedValue([{id: 's1'}]);

        const result = await fetchSessions(serverUrl, 'u1');

        expect(mockClient.getSessions).toHaveBeenCalledWith('u1');
        expect(result).toEqual([{id: 's1'}]);
    });

    it('should handle error during fetchSessions', async () => {
        const error = new Error('Test error');
        mockClient.getSessions.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchSessions(serverUrl, 'u1');

        expect(mockClient.getSessions).toHaveBeenCalledWith('u1');
        expect(logDebug).toHaveBeenCalledWith('error on fetchSessions', 'Full error message');
        expect(result).toBeUndefined();
    });
});

describe('logout', () => {
    test('logout', async () => {
        mockClient.logout.mockResolvedValue(undefined);
        const emitSpy = jest.spyOn(DeviceEventEmitter, 'emit');

        const result = await logout(serverUrl, undefined);

        expect(mockClient.logout).toHaveBeenCalledWith();
        expect(emitSpy).toHaveBeenCalledWith(Events.SERVER_LOGOUT, {
            serverUrl,
            removeServer: false,
            skipNavigation: false,
        });
        expect(result).toEqual({data: true});
    });

    it('should handle error during logout', async () => {
        const error = new Error('Test error');
        mockClient.logout.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');
        const mockAlert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const emitSpy = jest.spyOn(DeviceEventEmitter, 'emit');

        const result = await logout(serverUrl, undefined);

        expect(mockClient.logout).toHaveBeenCalledWith();
        expect(logDebug).toHaveBeenCalledWith('error on logout', 'Full error message');
        expect(mockAlert).toHaveBeenCalledWith('Logout not complete', expect.stringContaining('not fully logged out'), [
            {text: 'Cancel', style: 'cancel'},
            {text: 'Continue Anyway', onPress: expect.any(Function)},
        ]);
        expect(emitSpy).not.toHaveBeenCalledWith(Events.SERVER_LOGOUT, expect.anything());
        expect(result).toEqual({data: false});

        // Continue Anyway retries locally (skipServerLogout) and emits SERVER_LOGOUT.
        const buttons = getFirstCall(mockAlert)[2] as {onPress?: () => void}[];
        buttons[1].onPress?.();
        expect(emitSpy).toHaveBeenCalledWith(Events.SERVER_LOGOUT, {
            serverUrl,
            removeServer: false,
            skipNavigation: false,
        });
        expect(mockClient.logout).toHaveBeenCalledTimes(1);
    });

    it('should force logout on alert when server logout fails and logoutOnAlert is set', async () => {
        mockClient.logout.mockRejectedValue(new Error('Test error'));
        const mockAlert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const emitSpy = jest.spyOn(DeviceEventEmitter, 'emit');

        const result = await logout(serverUrl, undefined, {logoutOnAlert: true});

        expect(mockAlert).toHaveBeenCalledWith(
            'Logout not complete',
            expect.stringContaining('could not log you out'),
            [{text: 'OK', onPress: undefined}],
        );
        expect(emitSpy).toHaveBeenCalledWith(Events.SERVER_LOGOUT, {
            serverUrl,
            removeServer: false,
            skipNavigation: false,
        });
        expect(result).toEqual({data: true});
    });

    it('should not show the logout alert when skipAlert is set', async () => {
        mockClient.logout.mockRejectedValue(new Error('Test error'));
        const mockAlert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
        const emitSpy = jest.spyOn(DeviceEventEmitter, 'emit');

        const result = await logout(serverUrl, undefined, {skipAlert: true});

        expect(mockAlert).not.toHaveBeenCalled();
        expect(emitSpy).toHaveBeenCalledWith(Events.SERVER_LOGOUT, {
            serverUrl,
            removeServer: false,
            skipNavigation: false,
        });
        expect(result).toEqual({data: true});
    });
});

describe('scheduleSessionNotification', () => {
    test('scheduleSessionNotification', async () => {
        const result = await scheduleSessionNotification(serverUrl);

        expect(result).toEqual({});
    });
});

describe('completeSSOLogin', () => {
    test('completeSSOLogin', async () => {
        mockClient.getMe.mockResolvedValue(user);

        const result = await completeSSOLogin(serverUrl, 'cloud.example', 'appv1', mockClient as any);

        expect(mockClient.getMe).toHaveBeenCalledWith();
        expect(loginEntry).toHaveBeenCalledWith({serverUrl});
        expect(result).toEqual({failed: false});
        const {database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        expect((await getUserById(database, 'u1'))?.id).toBe('u1');
    });

    it('should handle error during completeSSOLogin', async () => {
        const error = new Error('Test error');
        mockClient.getMe.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await completeSSOLogin(serverUrl, 'cloud.example', 'appv1', mockClient as any);

        expect(mockClient.getMe).toHaveBeenCalledWith();
        expect(logDebug).toHaveBeenCalledWith('error on ssoLogin', 'Full error message');
        expect(result).toEqual({error, failed: true});
    });
});

describe('ssoLogin', () => {
    test('ssoLogin', async () => {
        mockClient.getMe.mockResolvedValue(user);

        const result = await ssoLogin(serverUrl, 'cloud.example', 'appv1', 'tok', 'csrf');

        expect(mockClient.setClientCredentials).toHaveBeenCalledWith('tok');
        expect(mockClient.setCSRFToken).toHaveBeenCalledWith('csrf');
        expect(mockClient.getMe).toHaveBeenCalledWith();
        expect(result).toEqual({failed: false});
    });

    it('should handle error during ssoLogin', async () => {
        const error = new Error('Test error');
        mockClient.getMe.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await ssoLogin(serverUrl, 'cloud.example', 'appv1', 'tok');

        expect(mockClient.getMe).toHaveBeenCalledWith();
        expect(logDebug).toHaveBeenCalledWith('error on ssoLogin', 'Full error message');
        expect(result).toEqual({error, failed: true});
    });
});

describe('ssoLoginWithOidcTokens', () => {
    test('ssoLoginWithOidcTokens', async () => {
        mockClient.getMe.mockResolvedValue(user);

        const result = await ssoLoginWithOidcTokens(serverUrl, 'cloud.example', tokens as any);

        expect(setServerCredentials).toHaveBeenCalledWith(
            serverUrl,
            'new-access',
            {refreshToken: 'new-refresh', expiresAt: 9999999999, clientId: 'plaat-fm-web'},
            {allowAfterRemoval: true},
        );
        expect(NetworkManager.createClient).toHaveBeenCalledWith(serverUrl, 'new-access');
        expect(result).toEqual({failed: false});
    });

    it('should roll back stored credentials when login fails', async () => {
        mockClient.getMe.mockResolvedValue(undefined);

        const result = await ssoLoginWithOidcTokens(serverUrl, 'cloud.example', tokens as any);

        expect(NetworkManager.createClient).toHaveBeenCalledWith(serverUrl, 'new-access');
        expect(removeServerCredentials).toHaveBeenCalledWith(serverUrl);
        expect(NetworkManager.invalidateClient).toHaveBeenCalledWith(serverUrl);
        expect(result).toEqual({error: 'Unable to determine current user', failed: true});
    });

    it('should handle error during ssoLoginWithOidcTokens', async () => {
        const error = new Error('Test error');
        (setServerCredentials as jest.Mock).mockRejectedValueOnce(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await ssoLoginWithOidcTokens(serverUrl, 'cloud.example', tokens as any);

        expect(logDebug).toHaveBeenCalledWith('error on ssoLoginWithOidcTokens', 'Full error message');
        expect(removeServerCredentials).toHaveBeenCalledWith(serverUrl);
        expect(result).toEqual({error, failed: true});
    });
});
