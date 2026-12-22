// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import DatabaseManager from '@plaatfm/core/database/manager';
import {getAllServerCredentials, removeServerCredentials} from '@plaatfm/core/utils/credentials';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {cancelAllSessionNotifications, terminateSession} from '@plaatfm/core/commands/local/session';
import {getServer} from '@plaatfm/core/queries/app/servers';
import {logWarning} from '@plaatfm/core/utils/log';

jest.mock('@plaatfm/core/utils/credentials', () => ({
    getAllServerCredentials: jest.fn(async () => []),
    removeServerCredentials: jest.fn(async () => undefined),
}));

jest.mock('@plaatfm/core/managers/network_manager', () => ({
    __esModule: true,
    default: {invalidateClient: jest.fn()},
}));

jest.mock('@plaatfm/core/utils/log', () => ({logWarning: jest.fn()}));

const serverUrl = 'https://example.test';

beforeEach(async () => {
    jest.clearAllMocks();
    await DatabaseManager.init([serverUrl]);
});

afterEach(async () => {
    await DatabaseManager.destroyServerDatabase(serverUrl);
});

describe('terminateSession', () => {
    it('should handle not found database', async () => {
        // deleteServerDatabase no-ops for an unknown server, so terminating
        // a session that was never initialised still succeeds.
        const result = await terminateSession('foo', false);

        expect(result.error).toBeUndefined();
        expect(removeServerCredentials).toHaveBeenCalledWith('foo');
    });

    it('should keep server record on logout successfully (removeServer=false)', async () => {
        const result = await terminateSession(serverUrl, false);

        expect(result.error).toBeUndefined();
        expect(removeServerCredentials).toHaveBeenCalledWith(serverUrl);
        expect(NetworkManager.invalidateClient).toHaveBeenCalledWith(serverUrl);
        // deleteServerDatabase keeps the server row (lastActiveAt=0) but
        // drops the in-memory database; destroy removes the row too.
        expect(DatabaseManager.serverDatabases[serverUrl]).toBeUndefined();
        await expect(getServer(serverUrl)).resolves.toBeDefined();
    });

    it('should destroy server record on forget successfully (removeServer=true)', async () => {
        const result = await terminateSession(serverUrl, true);

        expect(result.error).toBeUndefined();
        expect(removeServerCredentials).toHaveBeenCalledWith(serverUrl);
        expect(DatabaseManager.serverDatabases[serverUrl]).toBeUndefined();
        await expect(getServer(serverUrl)).resolves.toBeUndefined();
    });

    it('should handle errors when removing credentials fails', async () => {
        jest.mocked(removeServerCredentials).mockRejectedValueOnce(new Error('keychain locked'));

        const result = await terminateSession(serverUrl, false);

        expect(result.error?.[0]?.operation).toBe('removeServerCredentials');
    });
});

describe('cancelAllSessionNotifications', () => {
    it('should handle not found database', async () => {
        jest.mocked(getAllServerCredentials).mockResolvedValueOnce([{serverUrl: 'foo'}] as never);

        await expect(cancelAllSessionNotifications()).resolves.toBeUndefined();
    });

    it('should cancel notifications successfully', async () => {
        jest.mocked(getAllServerCredentials).mockResolvedValueOnce([
            {serverUrl},
            {serverUrl: 'https://other.test'},
        ] as never);

        await expect(cancelAllSessionNotifications()).resolves.toBeUndefined();
    });

    it('should handle errors when reading credentials fails', async () => {
        jest.mocked(getAllServerCredentials).mockRejectedValueOnce(new Error('keychain locked'));

        await expect(cancelAllSessionNotifications()).resolves.toBeUndefined();
        expect(logWarning).toHaveBeenCalledWith('cancelAllSessionNotifications', expect.any(Error));
    });
});
