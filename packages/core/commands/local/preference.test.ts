// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Preferences} from '@plaatfm/core/constants';
import {SYSTEM_IDENTIFIERS} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';
import TestHelper from '@test/test_helper';
import {savePreference, saveThemePreference} from '@plaatfm/core/commands/local/preference';
import {queryThemePreferences} from '@plaatfm/core/queries/servers/preference';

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

describe('savePreference', () => {
    const preference = () =>
        TestHelper.fakePreference({
            category: Preferences.CATEGORIES.THEME,
            name: 'theme',
            user_id: 'user1',
            value: '{"name":"dark"}',
        });

    it('should handle not found database', async () => {
        const result = await savePreference('foo', [preference()]);

        expect(result).toEqual({error: expect.anything()});
    });

    it('should save preference successfully', async () => {
        const result = await savePreference(serverUrl, [preference()]);

        expect(result.error).toBeUndefined();
        expect(result.preferences).toHaveLength(1);
        const stored = await queryThemePreferences(database).fetch();
        expect(stored).toHaveLength(1);
        expect(stored[0].value).toBe('{"name":"dark"}');
    });

    it('should handle database errors', async () => {
        jest.spyOn(operator, 'handlePreferences').mockRejectedValueOnce(new Error('boom'));

        const result = await savePreference(serverUrl, [preference()]);

        expect(result.error).toBeTruthy();
    });
});

describe('saveThemePreference', () => {
    it('should handle not found database', async () => {
        const result = await saveThemePreference('foo', 'dark');

        expect(result).toEqual({error: expect.anything()});
    });

    it('should save theme preference successfully', async () => {
        await operator.handleSystem({
            systems: [{id: SYSTEM_IDENTIFIERS.CURRENT_USER_ID, value: 'user1'}],
            prepareRecordsOnly: false,
        });

        const result = await saveThemePreference(serverUrl, 'dark');

        expect(result.error).toBeUndefined();
        const stored = await queryThemePreferences(database).fetch();
        expect(stored).toHaveLength(1);
        expect(stored[0].userId).toBe('user1');
        expect(stored[0].value).toBe('{"name":"dark"}');
    });

    it('should handle database errors', async () => {
        await operator.handleSystem({
            systems: [{id: SYSTEM_IDENTIFIERS.CURRENT_USER_ID, value: 'user1'}],
            prepareRecordsOnly: false,
        });
        jest.spyOn(operator, 'handlePreferences').mockRejectedValueOnce(new Error('boom'));

        const result = await saveThemePreference(serverUrl, 'dark');

        expect(result.error).toBeTruthy();
    });
});
