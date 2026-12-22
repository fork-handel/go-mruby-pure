// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {firstValueFrom} from 'rxjs';

import {SYSTEM_IDENTIFIERS} from '@plaatfm/core/constants/database';

import DatabaseManager from '@plaatfm/core/database/manager';
import TestHelper from '@test/test_helper';

import {
    getCurrentUserId,
    getConfig,
    getConfigValue,
    getConfigBooleanValue,
    getSecurityConfig,
    prepareCommonSystemValues,
    observeCurrentUserId,
    observeConfigValue,
} from '@plaatfm/core/queries/servers/system';

jest.mock('expo-application', () => {
    return {
        nativeApplicationVersion: '1.2.3',
        nativeBuildVersion: '456',
    };
});

describe('System Queries', () => {
    const serverUrl = 'system.observe.test.com';

    let database: ReturnType<typeof DatabaseManager.getServerDatabaseAndOperator>['database'];

    let operator: ReturnType<typeof DatabaseManager.getServerDatabaseAndOperator>['operator'];

    beforeEach(async () => {
        await DatabaseManager.init([serverUrl]);
        ({database, operator} = DatabaseManager.serverDatabases[serverUrl]!);
    });

    afterEach(async () => {
        await DatabaseManager.destroyServerDatabase(serverUrl);
    });

    describe('querySystemValue', () => {
        it.todo('add tests for querySystemValue');
    });

    describe('getSystemValue', () => {
        it.todo('add tests for getSystemValue');
    });

    describe('observeSystemValue', () => {
        it.todo('add tests for observeSystemValue');
    });

    describe('getCurrentUserId', () => {
        it('getCurrentUserId returns empty string when not set', async () => {
            expect(await getCurrentUserId(database)).toBe('');
        });

        it('getCurrentUserId returns value when set', async () => {
            await operator.handleSystem({
                systems: [{id: SYSTEM_IDENTIFIERS.CURRENT_USER_ID, value: 'user1'}],
                prepareRecordsOnly: false,
            });
            expect(await getCurrentUserId(database)).toBe('user1');
        });
    });

    describe('observeCurrentUserId', () => {
        it('observeCurrentUserId emits empty string when not set', async () => {
            expect(await firstValueFrom(observeCurrentUserId(database))).toBe('');
        });
    });

    describe('getCurrentDriveId', () => {
        it.todo('add tests for getCurrentDriveId');
    });

    describe('observeCurrentDriveId', () => {
        it.todo('add tests for observeCurrentDriveId');
    });

    describe('getConfig', () => {
        it('getConfig returns all config as object', async () => {
            await operator.handleConfigs({
                configs: [
                    {id: 'SiteName', value: 'MyMattermost'},
                    {id: 'Version', value: '7.0.0'},
                ],
                configsToDelete: [],
                prepareRecordsOnly: false,
            });
            const config = await getConfig(database);
            expect(config.SiteName).toBe('MyMattermost');
            expect(config.Version).toBe('7.0.0');
        });
    });

    describe('queryConfigValue', () => {
        it.todo('add tests for queryConfigValue');
    });

    describe('getSecurityConfig', () => {
        it('getSecurityConfig returns only the security keys', async () => {
            await operator.handleConfigs({
                configs: [
                    {id: 'SiteName', value: 'MyMattermost'},
                    {id: 'MobileEnableBiometrics', value: 'true'},
                    {id: 'MobileJailbreakProtection', value: 'true'},
                    {id: 'MobilePreventScreenCapture', value: 'false'},
                    {id: 'Version', value: '7.0.0'},
                ],
                configsToDelete: [],
                prepareRecordsOnly: false,
            });

            expect(await getSecurityConfig(database)).toEqual({
                SiteName: 'MyMattermost',
                MobileEnableBiometrics: 'true',
                MobileJailbreakProtection: 'true',
                MobilePreventScreenCapture: 'false',
            });
        });
    });

    describe('getConfigValue', () => {
        it('getConfigValue returns undefined when key missing', async () => {
            expect(await getConfigValue(database, 'SiteName')).toBeUndefined();
        });

        it('getConfigValue returns value when key present', async () => {
            await operator.handleConfigs({
                configs: [{id: 'SiteName', value: 'Test'}],
                configsToDelete: [],
                prepareRecordsOnly: false,
            });
            expect(await getConfigValue(database, 'SiteName')).toBe('Test');
        });
    });

    describe('getConfigBooleanValue', () => {
        it("getConfigBooleanValue returns true only for the string 'true'", async () => {
            await operator.handleConfigs({
                configs: [{id: 'EnableCustomEmoji', value: 'true'}],
                configsToDelete: [],
                prepareRecordsOnly: false,
            });
            expect(await getConfigBooleanValue(database, 'EnableCustomEmoji')).toBe(true);
        });

        it("getConfigBooleanValue returns false for a non-'true' string value", async () => {
            await operator.handleConfigs({
                configs: [{id: 'EnableCustomEmoji', value: 'false'}],
                configsToDelete: [],
                prepareRecordsOnly: false,
            });
            expect(await getConfigBooleanValue(database, 'EnableCustomEmoji')).toBe(false);
        });

        it('getConfigBooleanValue returns the default value when the key is missing', async () => {
            expect(await getConfigBooleanValue(database, 'EnableCustomEmoji')).toBe(false);
            expect(await getConfigBooleanValue(database, 'EnableCustomEmoji', true)).toBe(true);
        });
    });

    describe('observeConfigValue', () => {
        it('observeConfigValue emits value for key', async () => {
            await operator.handleConfigs({
                configs: [{id: 'Version', value: '8.0.0'}],
                configsToDelete: [],
                prepareRecordsOnly: false,
            });
            expect(await firstValueFrom(observeConfigValue(database, 'Version'))).toBe('8.0.0');
        });

        it('observeConfigValue emits undefined when key missing', async () => {
            expect(await firstValueFrom(observeConfigValue(database, 'SiteName'))).toBeUndefined();
        });
    });

    describe('prepareCommonSystemValues', () => {
        it('prepareCommonSystemValues returns system models', async () => {
            const models = await prepareCommonSystemValues(operator, {currentUserId: 'u1', currentDriveId: 'd1'});
            // Prepared records must be batched or WatermelonDB's invariant
            // (prepareUpdate not sent to batch() synchronously) crashes the worker.
            await operator.batchRecords(models, 'prepareCommonSystemValues test');
            expect(models.length).toBeGreaterThan(0);
        });
    });
});
