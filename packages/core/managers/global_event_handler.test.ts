// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {DeviceEventEmitter} from 'react-native';

import {restoreServerAfterDatabaseWipe} from '@plaatfm/core/commands/remote/restore_server';
import {Events} from '@plaatfm/core/constants';
import DatabaseManager from '@plaatfm/core/database/manager';
import {attemptServerDatabaseRecovery} from '@plaatfm/core/database/recovery';
import JavascriptAndNativeErrorHandler from '@plaatfm/core/utils/error_handling';
import {logError} from '@plaatfm/core/utils/log';

import GlobalEventHandler from '@plaatfm/core/managers/global_event_handler';

jest.mock('@plaatfm/core/commands/remote/restore_server', () => ({restoreServerAfterDatabaseWipe: jest.fn()}));
jest.mock('@plaatfm/core/database/manager', () => ({__esModule: true, default: {getServerUrlForDatabase: jest.fn()}}));
jest.mock('@plaatfm/core/database/recovery', () => ({attemptServerDatabaseRecovery: jest.fn()}));
jest.mock('@plaatfm/core/utils/error_handling', () => ({__esModule: true, default: {initializeErrorHandling: jest.fn()}}));
jest.mock('@plaatfm/core/utils/log');

describe('GlobalEventHandler', () => {
    const serverUrl = 'http://server.com';
    const event = {database: {}, error: new Error('database disk image is malformed'), source: 'batchRecords'};

    beforeEach(() => {
        jest.mocked(attemptServerDatabaseRecovery).mockResolvedValue(undefined as never);
    });

    it('should install the global error handler on init', () => {
        GlobalEventHandler.init();
        expect(JavascriptAndNativeErrorHandler.initializeErrorHandling).toHaveBeenCalledTimes(1);
    });

    it('should recover the server database when corruption is reported', () => {
        jest.mocked(DatabaseManager.getServerUrlForDatabase).mockReturnValue(serverUrl);

        DeviceEventEmitter.emit(Events.DATABASE_CORRUPTION_DETECTED, event);

        expect(attemptServerDatabaseRecovery).toHaveBeenCalledWith(
            DatabaseManager,
            serverUrl,
            event.error,
            event.source,
            restoreServerAfterDatabaseWipe,
        );
    });

    it('should skip recovery when the database has no server', () => {
        jest.mocked(DatabaseManager.getServerUrlForDatabase).mockReturnValue(undefined);

        DeviceEventEmitter.emit(Events.DATABASE_CORRUPTION_DETECTED, event);

        expect(attemptServerDatabaseRecovery).not.toHaveBeenCalled();
    });

    it('should log when recovery itself fails', async () => {
        jest.mocked(DatabaseManager.getServerUrlForDatabase).mockReturnValue(serverUrl);
        jest.mocked(attemptServerDatabaseRecovery).mockRejectedValue(new Error('recovery failed'));

        DeviceEventEmitter.emit(Events.DATABASE_CORRUPTION_DETECTED, event);
        await new Promise(process.nextTick);

        expect(logError).toHaveBeenCalledWith(
            'onDatabaseCorruptionDetected: unhandled recovery error',
            'recovery failed',
        );
    });

    it('should stop listening after cleanup', () => {
        GlobalEventHandler.cleanup();
        DeviceEventEmitter.emit(Events.DATABASE_CORRUPTION_DETECTED, event);
        expect(attemptServerDatabaseRecovery).not.toHaveBeenCalled();
    });
});
