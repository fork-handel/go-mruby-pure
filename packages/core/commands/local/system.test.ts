// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import DatabaseManager from '@plaatfm/core/database/manager';
import {setCurrentDriveId, setCurrentUserId, storeConfig} from '@plaatfm/core/commands/local/system';
import {getConfigValue, getCurrentDriveId, getCurrentUserId} from '@plaatfm/core/queries/servers/system';

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import type Database from '@nozbe/watermelondb/Database';

const serverUrl = 'baseHandler.test.com';

let database: Database;
let operator: ServerDataOperator;

jest.mock('@plaatfm/core/utils/log', () => ({logError: jest.fn()}));

beforeEach(async () => {
    await DatabaseManager.init([serverUrl]);
    ({database, operator} = DatabaseManager.serverDatabases[serverUrl]!);
});

afterEach(async () => {
    await DatabaseManager.destroyServerDatabase(serverUrl);
});

describe('setCurrentUserId', () => {
    it('should handle not found database', async () => {
        const result = await setCurrentUserId('foo', 'u1');

        expect(result).toEqual({error: expect.anything()});
    });

    it('should set current user id successfully', async () => {
        const result = await setCurrentUserId(serverUrl, 'u1');

        expect(result.error).toBeUndefined();
        expect(await getCurrentUserId(database)).toBe('u1');
    });

    it('should handle database errors', async () => {
        jest.spyOn(operator, 'handleSystem').mockRejectedValueOnce(new Error('boom'));

        const result = await setCurrentUserId(serverUrl, 'u1');

        expect(result.error).toBeTruthy();
    });
});

describe('setCurrentDriveId', () => {
    it('should handle not found database', async () => {
        const result = await setCurrentDriveId('foo', 'd1');

        expect(result).toEqual({error: expect.anything()});
    });

    it('should set current drive id successfully', async () => {
        const result = await setCurrentDriveId(serverUrl, 'd1');

        expect(result.error).toBeUndefined();
        expect(await getCurrentDriveId(database)).toBe('d1');
    });

    it('should handle database errors', async () => {
        jest.spyOn(operator, 'handleSystem').mockRejectedValueOnce(new Error('boom'));

        const result = await setCurrentDriveId(serverUrl, 'd1');

        expect(result.error).toBeTruthy();
    });
});

describe('storeConfig', () => {
    it('should handle not found database', async () => {
        const result = await storeConfig('foo', {Version: '1.0'});

        expect(result).toEqual({error: expect.anything()});
    });

    it('should store config successfully', async () => {
        const result = await storeConfig(serverUrl, {Version: '1.0'});

        expect(result.error).toBeUndefined();
        expect(await getConfigValue(database, 'Version')).toBe('1.0');
    });

    it('should handle database errors', async () => {
        jest.spyOn(operator, 'handleConfigs').mockRejectedValueOnce(new Error('boom'));

        const result = await storeConfig(serverUrl, {Version: '1.0'});

        expect(result.error).toBeTruthy();
    });
});
