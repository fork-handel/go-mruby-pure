// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {SYSTEM_IDENTIFIERS} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';
import TestHelper from '@test/test_helper';
import {getCurrentUserLocale, setUserLocale, setUserRoles} from '@plaatfm/core/commands/local/user';
import {getUserById} from '@plaatfm/core/queries/servers/user';

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import type Database from '@nozbe/watermelondb/Database';

const serverUrl = 'baseHandler.test.com';
const userId = 'u1';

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

describe('setUserLocale', () => {
    it('should handle not found database', async () => {
        const result = await setUserLocale('foo', userId, 'en');

        expect(result).toEqual({error: expect.anything()});
    });

    it('should handle user not found', async () => {
        const result = await setUserLocale(serverUrl, userId, 'en');

        expect(result).toEqual({error: 'User not found'});
    });

    it('should set user locale successfully', async () => {
        await operator.handleUsers({users: [TestHelper.fakeUser({id: userId})], prepareRecordsOnly: false});

        const result = await setUserLocale(serverUrl, userId, 'en');

        expect(result.error).toBeUndefined();
        const user = await getUserById(database, userId);
        expect(user?.preferredLanguage).toBe('en');
    });

    it('should handle database write errors', async () => {
        await operator.handleUsers({users: [TestHelper.fakeUser({id: userId})], prepareRecordsOnly: false});
        jest.spyOn(database, 'write').mockRejectedValueOnce(new Error('boom'));

        const result = await setUserLocale(serverUrl, userId, 'en');

        expect(result.error).toBeTruthy();
    });
});

describe('setUserRoles', () => {
    it('should handle not found database', async () => {
        const result = await setUserRoles('foo', userId, ['admin']);

        expect(result).toEqual({error: expect.anything()});
    });

    it('should handle user not found', async () => {
        const result = await setUserRoles(serverUrl, userId, ['admin']);

        expect(result).toEqual({error: 'User not found'});
    });

    it('should set user roles successfully', async () => {
        await operator.handleUsers({users: [TestHelper.fakeUser({id: userId})], prepareRecordsOnly: false});

        const result = await setUserRoles(serverUrl, userId, ['admin', 'user']);

        expect(result.error).toBeUndefined();
        const user = await getUserById(database, userId);
        expect(user?.roles).toBe('admin user');
    });

    it('should handle database write errors', async () => {
        await operator.handleUsers({users: [TestHelper.fakeUser({id: userId})], prepareRecordsOnly: false});
        jest.spyOn(database, 'write').mockRejectedValueOnce(new Error('boom'));

        const result = await setUserRoles(serverUrl, userId, ['admin']);

        expect(result.error).toBeTruthy();
    });
});

describe('getCurrentUserLocale', () => {
    it('should handle not found database', async () => {
        await expect(getCurrentUserLocale('foo')).resolves.toBe('en');
    });

    it('should handle user not found', async () => {
        await expect(getCurrentUserLocale(serverUrl)).resolves.toBe('en');
    });

    it('should return current user locale successfully', async () => {
        await operator.handleUsers({
            users: [TestHelper.fakeUser({id: userId, preferredLanguage: 'de'})],
            prepareRecordsOnly: false,
        });
        await operator.handleSystem({
            systems: [{id: SYSTEM_IDENTIFIERS.CURRENT_USER_ID, value: userId}],
            prepareRecordsOnly: false,
        });

        await expect(getCurrentUserLocale(serverUrl)).resolves.toBe('de');
    });

    it('should handle database errors by falling back to en', async () => {
        const spy = jest.spyOn(DatabaseManager, 'getServerDatabaseAndOperator').mockImplementation(() => {
            throw new Error('boom');
        });

        await expect(getCurrentUserLocale(serverUrl)).resolves.toBe('en');
        spy.mockRestore();
    });
});
