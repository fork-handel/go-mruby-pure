import {Preferences} from '@plaatfm/core/constants';
import DatabaseManager from '@plaatfm/core/database/manager';
import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import TestHelper from '@test/test_helper';
import {queryThemePreferences} from '@plaatfm/core/queries/servers/preference';

import type {Database} from '@nozbe/watermelondb';

const preference = (value: string, user_id = 'user1'): PreferenceType =>
    TestHelper.fakePreference({category: Preferences.CATEGORIES.THEME, name: 'theme', user_id, value});

describe('*** Operator: Preference Handlers tests ***', () => {
    let database: Database;
    let operator: ServerDataOperator;

    beforeAll(async () => {
        await DatabaseManager.init(['baseHandler.test.com']);
        ({database, operator} = DatabaseManager.serverDatabases['baseHandler.test.com']!);
    });

    afterAll(async () => {
        await DatabaseManager.destroyServerDatabase('baseHandler.test.com');
    });

    afterEach(async () => {
        await database.write(async () => {
            await database.unsafeResetDatabase();
        });
    });

    it('=> handlePreferences: should write the theme preference', async () => {
        await operator.handlePreferences({preferences: [preference('{"name":"dark"}')], prepareRecordsOnly: false});

        const stored = await queryThemePreferences(database).fetch();
        expect(stored).toHaveLength(1);
        expect(stored[0].category).toBe(Preferences.CATEGORIES.THEME);
        expect(stored[0].name).toBe('theme');
        expect(stored[0].value).toBe('{"name":"dark"}');
    });

    it('=> handlePreferences: should update the existing row instead of duplicating it', async () => {
        await operator.handlePreferences({preferences: [preference('{"name":"dark"}')], prepareRecordsOnly: false});
        await operator.handlePreferences({preferences: [preference('{"name":"light"}')], prepareRecordsOnly: false});

        const stored = await queryThemePreferences(database).fetch();
        expect(stored).toHaveLength(1);
        expect(stored[0].value).toBe('{"name":"light"}');
    });

    it('=> handlePreferences: should key the row by category-name even when user_id changes', async () => {
        await operator.handlePreferences({preferences: [preference('{"name":"dark"}', '')], prepareRecordsOnly: false});
        await operator.handlePreferences({
            preferences: [preference('{"name":"light"}', 'user1')],
            prepareRecordsOnly: false,
        });

        const stored = await queryThemePreferences(database).fetch();
        expect(stored).toHaveLength(1);
        expect(stored[0].value).toBe('{"name":"light"}');
        expect(stored[0].userId).toBe('user1');
    });

    it('=> handlePreferences: sync removes preferences that are no longer present', async () => {
        await operator.handlePreferences({preferences: [preference('{"name":"dark"}')], prepareRecordsOnly: false});
        await operator.handlePreferences({
            preferences: [{category: 'other', name: 'kept', user_id: 'user1', value: 'true'}],
            prepareRecordsOnly: false,
            sync: true,
        });

        expect(await queryThemePreferences(database).fetch()).toHaveLength(0);
        expect(await database.get('Preference').query().fetch()).toHaveLength(1);
    });

    it('=> handlePreferences: emits nothing when the value is unchanged', async () => {
        await operator.handlePreferences({preferences: [preference('{"name":"dark"}')], prepareRecordsOnly: false});
        const records = await operator.handlePreferences({
            preferences: [preference('{"name":"dark"}')],
            prepareRecordsOnly: false,
        });

        expect(records).toHaveLength(0);
    });
});
