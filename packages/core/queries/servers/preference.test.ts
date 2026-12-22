// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Preferences} from '@plaatfm/core/constants';
import DatabaseManager from '@plaatfm/core/database/manager';

import TestHelper from '@test/test_helper';

import {queryPreferencesByCategoryAndName, queryThemePreferences} from '@plaatfm/core/queries/servers/preference';

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';

import type {Database} from '@nozbe/watermelondb';

describe('Preference Queries', () => {
    const serverUrl = 'baseHandler.test.com';

    let database: Database;

    let operator: ServerDataOperator;

    beforeEach(async () => {
        await DatabaseManager.init([serverUrl]);
        ({database, operator} = DatabaseManager.serverDatabases[serverUrl]!);
    });

    afterEach(async () => {
        await DatabaseManager.destroyServerDatabase(serverUrl);
    });

    describe('queryPreferencesByCategoryAndName', () => {
        it('should query by category only', async () => {
            await operator.handlePreferences({
                preferences: [
                    {
                        user_id: 'user1',
                        category: 'advanced_settings',
                        name: 'test1',
                        value: 'value1',
                    },
                    {
                        user_id: 'user1',
                        category: 'advanced_settings',
                        name: 'test2',
                        value: 'value2',
                    },
                    {
                        user_id: 'user1',
                        category: 'display_settings',
                        name: 'name_format',
                        value: 'username',
                    },
                ],
                prepareRecordsOnly: false,
            });

            const prefs = await queryPreferencesByCategoryAndName(database, 'advanced_settings').fetch();
            expect(prefs.length).toBe(2);
        });

        it('should query by category and name', async () => {
            await operator.handlePreferences({
                preferences: [
                    {
                        user_id: 'user1',
                        category: 'advanced_settings',
                        name: 'test1',
                        value: 'value1',
                    },
                    {
                        user_id: 'user1',
                        category: 'advanced_settings',
                        name: 'test2',
                        value: 'value2',
                    },
                ],
                prepareRecordsOnly: false,
            });

            const prefs = await queryPreferencesByCategoryAndName(database, 'advanced_settings', 'test1').fetch();
            expect(prefs.length).toBe(1);
            expect(prefs[0].name).toBe('test1');
        });

        it('should query by category, name and value', async () => {
            await operator.handlePreferences({
                preferences: [
                    {
                        user_id: 'user1',
                        category: 'advanced_settings',
                        name: 'test1',
                        value: 'value1',
                    },
                    {
                        user_id: 'user1',
                        category: 'advanced_settings',
                        name: 'test1',
                        value: 'value2',
                    },
                ],
                prepareRecordsOnly: false,
            });

            const prefs = await queryPreferencesByCategoryAndName(
                database,
                'advanced_settings',
                'test1',
                'value1',
            ).fetch();
            expect(prefs.length).toBe(1);
            expect(prefs[0].value).toBe('value1');
        });
    });

    describe('queryThemePreferences', () => {
        beforeEach(async () => {
            await operator.handlePreferences({
                preferences: [
                    {
                        user_id: 'user1',
                        category: 'display_settings',
                        name: 'display_test',
                        value: 'display_value',
                    },
                    {
                        user_id: 'user1',
                        category: 'flagged_post',
                        name: 'post1',
                        value: 'saved',
                    },
                    {
                        user_id: 'user1',
                        category: Preferences.CATEGORIES.THEME,
                        name: 'theme1',
                        value: '{"type":"dark"}',
                    },
                    {
                        user_id: 'user1',
                        category: 'sidebar_settings',
                        name: 'sidebar_test',
                        value: 'sidebar_value',
                    },
                    {
                        user_id: 'user1',
                        category: 'emoji',
                        name: 'emoji_test',
                        value: 'emoji_value',
                    },
                    {
                        user_id: 'user1',
                        category: 'advanced_settings',
                        name: 'advanced_test',
                        value: 'advanced_value',
                    },
                ],
                prepareRecordsOnly: false,
            });
        });
        it('should query theme preferences', async () => {
            const prefs = await queryThemePreferences(database).fetch();
            expect(prefs.length).toBe(1);
            expect(prefs[0].category).toBe(Preferences.CATEGORIES.THEME);
        });
    });
});
