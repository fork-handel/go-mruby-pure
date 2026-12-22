// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import NetInfo, {type NetInfoState} from '@react-native-community/netinfo';
import {DeviceEventEmitter} from 'react-native';

import {wipeServerDatabaseWithRetry} from '@plaatfm/core/commands/local/wipe';
import {loginEntry} from '@plaatfm/core/commands/remote/entry';
import {restoreServerAfterDatabaseWipe} from '@plaatfm/core/commands/remote/restore_server';
import {fetchMe} from '@plaatfm/core/commands/remote/user';
import {Events} from '@plaatfm/core/constants';
import Launch from '@plaatfm/core/constants/launch';
import DatabaseManager from '@plaatfm/core/database/manager';
import {getServerCredentials} from '@plaatfm/core/utils/credentials';
import {determineRouteFromLaunchProps} from '@plaatfm/core/auth/launch';
import {getFullErrorMessage, isErrorWithStatusCode} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';
import TestHelper from '@test/test_helper';
import {navigateToPath} from '@plaatfm/core/utils/navigation';

jest.mock('@react-native-community/netinfo', () => ({
    ...jest.requireActual('@react-native-community/netinfo'),
    __esModule: true,
    default: {fetch: jest.fn()},
}));
jest.mock('@plaatfm/core/utils/navigation', () => ({
    navigateToPath: jest.fn(),
}));
jest.mock('@plaatfm/core/commands/local/wipe', () => ({
    wipeServerDatabaseWithRetry: jest.fn(),
}));
jest.mock('@plaatfm/core/commands/local/system', () => ({
    setCurrentUserId: jest.fn().mockResolvedValue({}),
}));
jest.mock('@plaatfm/core/commands/remote/entry', () => ({
    loginEntry: jest.fn(),
}));
jest.mock('@plaatfm/core/commands/remote/user', () => ({
    fetchMe: jest.fn(),
}));
jest.mock('@plaatfm/core/utils/credentials', () => ({
    getServerCredentials: jest.fn(),
}));
jest.mock('@plaatfm/core/auth/launch', () => ({
    determineRouteFromLaunchProps: jest.fn(),
}));
jest.mock('@plaatfm/core/utils/log');
jest.mock('@plaatfm/core/utils/errors');

const serverUrl = 'https://server.test';
const fakeUser = TestHelper.fakeUser({id: 'u1', mail: 'u@example.com'});

let updatePersistenceFlagSpy: jest.SpyInstance;
let setActiveServerDatabaseSpy: jest.SpyInstance;

beforeEach(async () => {
    jest.clearAllMocks();
    await DatabaseManager.init([serverUrl]);
    updatePersistenceFlagSpy = jest.spyOn(DatabaseManager, 'updatePersistenceFlag').mockResolvedValue(undefined);
    setActiveServerDatabaseSpy = jest.spyOn(DatabaseManager, 'setActiveServerDatabase').mockResolvedValue(undefined);
    jest.mocked(fetchMe).mockResolvedValue({user: fakeUser} as never);
    jest.mocked(wipeServerDatabaseWithRetry).mockResolvedValue({success: true});
    jest.mocked(NetInfo.fetch).mockResolvedValue({isConnected: true} as NetInfoState);
    jest.mocked(getServerCredentials).mockResolvedValue({serverUrl, userId: 'u1', token: 'tok-abc'});
    jest.mocked(loginEntry).mockResolvedValue({});
    jest.mocked(determineRouteFromLaunchProps).mockResolvedValue({
        route: '/(logged_in)/(home)',
        params: {launchType: Launch.Normal, serverUrl, coldStart: true},
    } as any);
});

afterEach(async () => {
    await DatabaseManager.destroyServerDatabase(serverUrl);
    jest.restoreAllMocks();
});

describe('restoreServerAfterDatabaseWipe', () => {
    test('restoreServerAfterDatabaseWipe', async () => {
        const result = await restoreServerAfterDatabaseWipe(serverUrl);

        expect(fetchMe).toHaveBeenCalledWith(serverUrl);
        expect(loginEntry).toHaveBeenCalledWith({serverUrl});
        expect(setActiveServerDatabaseSpy).toHaveBeenCalledWith(serverUrl);
        expect(updatePersistenceFlagSpy).toHaveBeenCalledWith(serverUrl, '');
        expect(determineRouteFromLaunchProps).toHaveBeenCalledWith({
            launchType: Launch.Normal,
            serverUrl,
            coldStart: true,
        });
        expect(navigateToPath).toHaveBeenCalledWith(
            '/(logged_in)/(home)',
            {launchType: Launch.Normal, serverUrl, coldStart: true},
            true,
        );
        expect(wipeServerDatabaseWithRetry).not.toHaveBeenCalled();
        expect(result).toEqual({});
    });

    it('on no device connectivity: returns no_connection without touching the database', async () => {
        jest.mocked(NetInfo.fetch).mockResolvedValue({isConnected: false} as NetInfoState);

        const result = await restoreServerAfterDatabaseWipe(serverUrl);

        expect(fetchMe).not.toHaveBeenCalled();
        expect(updatePersistenceFlagSpy).not.toHaveBeenCalled();
        expect(navigateToPath).not.toHaveBeenCalled();
        expect(result).toEqual({error: 'no_connection'});
    });

    it('on missing credentials: returns no_credentials without fetching the user', async () => {
        jest.mocked(getServerCredentials).mockResolvedValue(null);

        const result = await restoreServerAfterDatabaseWipe(serverUrl);

        expect(fetchMe).not.toHaveBeenCalled();
        expect(result).toEqual({error: 'no_credentials'});
    });

    it('on fetchMe failure: returns the error and skips loginEntry, wipe, and navigation', async () => {
        const fetchError = new Error('User fetch failed');
        jest.mocked(fetchMe).mockResolvedValue({error: fetchError} as never);
        const emitSpy = jest.spyOn(DeviceEventEmitter, 'emit');

        const result = await restoreServerAfterDatabaseWipe(serverUrl);

        expect(loginEntry).not.toHaveBeenCalled();
        expect(wipeServerDatabaseWithRetry).not.toHaveBeenCalled();
        expect(updatePersistenceFlagSpy).not.toHaveBeenCalled();
        expect(navigateToPath).not.toHaveBeenCalled();
        expect(emitSpy).not.toHaveBeenCalledWith(Events.SERVER_LOGOUT, expect.anything());
        expect(result).toEqual({error: fetchError});
    });

    it('on a 401 from fetchMe: emits SERVER_LOGOUT and returns without an error', async () => {
        jest.mocked(fetchMe).mockResolvedValue({error: {status_code: 401}} as never);
        (isErrorWithStatusCode as unknown as jest.Mock).mockReturnValue(true);
        const emitSpy = jest.spyOn(DeviceEventEmitter, 'emit');

        const result = await restoreServerAfterDatabaseWipe(serverUrl);

        expect(emitSpy).toHaveBeenCalledWith(Events.SERVER_LOGOUT, {serverUrl, removeServer: false});
        expect(loginEntry).not.toHaveBeenCalled();
        expect(navigateToPath).not.toHaveBeenCalled();
        expect(result).toEqual({});
    });

    it('on error from loginEntry: re-wipes the partial DB and returns the error', async () => {
        const wsError = new Error('WebSocket failed');
        jest.mocked(loginEntry).mockResolvedValue({error: wsError});

        const result = await restoreServerAfterDatabaseWipe(serverUrl);

        expect(wipeServerDatabaseWithRetry).toHaveBeenCalledWith(serverUrl);
        expect(updatePersistenceFlagSpy).not.toHaveBeenCalled();
        expect(navigateToPath).not.toHaveBeenCalled();
        expect(result).toEqual({error: wsError});
    });

    it('should handle error during restoreServerAfterDatabaseWipe', async () => {
        const error = new Error('Test error');
        jest.mocked(NetInfo.fetch).mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await restoreServerAfterDatabaseWipe(serverUrl);

        expect(logDebug).toHaveBeenCalledWith('error on restoreServerAfterDatabaseWipe', 'Full error message');
        expect(result).toEqual({error});
    });
});
