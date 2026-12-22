// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import DatabaseManager from '@plaatfm/core/database/manager';
import {disableFakeTimers, enableFakeTimers, flushAllTimers} from '@test/timer_helpers';
import {wipeServerDatabaseWithRetry} from '@plaatfm/core/commands/local/wipe';

const serverUrl = 'baseHandler.test.com';

jest.mock('@plaatfm/core/utils/log', () => ({
    logError: jest.fn(),
    logInfo: jest.fn(),
    logWarning: jest.fn(),
}));

beforeEach(async () => {
    jest.clearAllMocks();
    await DatabaseManager.init([serverUrl]);
});

afterEach(async () => {
    jest.restoreAllMocks();
    disableFakeTimers();
    await DatabaseManager.destroyServerDatabase(serverUrl);
});

describe('wipeServerDatabaseWithRetry', () => {
    it('should handle not found database', async () => {
        // wipeServerData no-ops for an unknown server (no server row), so
        // wiping a database that was never initialised succeeds at once.
        await expect(wipeServerDatabaseWithRetry('foo')).resolves.toEqual({success: true});
    });

    it('should wipe and recreate database successfully', async () => {
        const result = await wipeServerDatabaseWithRetry(serverUrl);

        expect(result).toEqual({success: true});
        expect(DatabaseManager.serverDatabases[serverUrl]).toBeDefined();
    });

    it('should handle errors after retrying', async () => {
        const spy = jest.spyOn(DatabaseManager, 'wipeServerData').mockRejectedValue(new Error('database locked'));
        enableFakeTimers();

        const result = wipeServerDatabaseWithRetry(serverUrl);
        await flushAllTimers();

        await expect(result).resolves.toEqual({success: false});
        expect(spy).toHaveBeenCalledTimes(6);
    });
});
