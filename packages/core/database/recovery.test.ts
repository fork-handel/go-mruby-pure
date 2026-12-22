// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MM_TABLES} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';
import {attemptServerDatabaseRecovery, resetDatabaseRecoveryStateForTests} from '@plaatfm/core/database/recovery';

jest.mock('@plaatfm/core/utils/log', () => ({
    logDebug: jest.fn(),
    logError: jest.fn(),
    logInfo: jest.fn(),
    logWarning: jest.fn(),
}));

const resync = jest.fn();

const {USER} = MM_TABLES.SERVER;
const serverUrl = 'https://recovery.test.com';
const loopServerUrl = 'https://loop.test.com';
const corruptionError = new Error('database disk image is malformed');

async function getUserCount(url: string): Promise<number> {
    const {database} = DatabaseManager.getServerDatabaseAndOperator(url);
    return database.get(USER).query().fetchCount();
}

async function seedUser(url: string, id = 'recovery-user') {
    const {operator} = DatabaseManager.getServerDatabaseAndOperator(url);
    await operator.handleUsers({
        users: [{id, displayName: id, mail: `${id}@example.com`}],
        prepareRecordsOnly: false,
    });
}

describe('database recovery', () => {
    beforeAll(async () => {
        await DatabaseManager.init([serverUrl, loopServerUrl]);
    });

    afterAll(async () => {
        for (const url of [serverUrl, loopServerUrl]) {
            if (DatabaseManager.serverDatabases[url]) {
                await DatabaseManager.destroyServerDatabase(url);
            }
        }
    });

    beforeEach(() => {
        jest.clearAllMocks();
        resetDatabaseRecoveryStateForTests();
        resync.mockResolvedValue({});
    });

    test('attemptServerDatabaseRecovery wipes and re-syncs corrupted databases', async () => {
        await seedUser(serverUrl);
        expect(await getUserCount(serverUrl)).toBeGreaterThan(0);

        const result = await attemptServerDatabaseRecovery(
            DatabaseManager,
            serverUrl,
            corruptionError,
            'batchRecords',
            resync,
        );

        expect(result).toBe(true);
        expect(await getUserCount(serverUrl)).toBe(0);
        expect(DatabaseManager.serverDatabases[serverUrl]).toBeDefined();
        expect(resync).toHaveBeenCalledWith(serverUrl);
    });

    test('attemptServerDatabaseRecovery logs when restore returns an error', async () => {
        await seedUser(serverUrl);
        resync.mockResolvedValue({error: 'no_connection'});

        const result = await attemptServerDatabaseRecovery(
            DatabaseManager,
            serverUrl,
            corruptionError,
            'batchRecords',
            resync,
        );

        expect(result).toBe(true);
        expect(resync).toHaveBeenCalledWith(serverUrl);
    });

    test('attemptServerDatabaseRecovery skips resync when none is given', async () => {
        await seedUser(serverUrl);

        const result = await attemptServerDatabaseRecovery(
            DatabaseManager,
            serverUrl,
            corruptionError,
            'createServerDatabase',
        );

        expect(result).toBe(true);
        expect(resync).not.toHaveBeenCalled();
    });

    test('attemptServerDatabaseRecovery ignores non-corruption errors', async () => {
        await seedUser(serverUrl);
        const countBefore = await getUserCount(serverUrl);

        const result = await attemptServerDatabaseRecovery(
            DatabaseManager,
            serverUrl,
            new Error('database is locked'),
            'batchRecords',
            resync,
        );

        expect(result).toBe(false);
        expect(await getUserCount(serverUrl)).toBe(countBefore);
        expect(resync).not.toHaveBeenCalled();
    });

    test('attemptServerDatabaseRecovery stops after the recovery limit is reached', async () => {
        await seedUser(loopServerUrl);

        await attemptServerDatabaseRecovery(DatabaseManager, loopServerUrl, corruptionError, 'first', resync);
        expect(await getUserCount(loopServerUrl)).toBe(0);

        await seedUser(loopServerUrl);
        expect(await getUserCount(loopServerUrl)).toBeGreaterThan(0);

        const result = await attemptServerDatabaseRecovery(
            DatabaseManager,
            loopServerUrl,
            corruptionError,
            'second',
            resync,
        );

        expect(result).toBe(false);
        expect(await getUserCount(loopServerUrl)).toBeGreaterThan(0);
    });
});
