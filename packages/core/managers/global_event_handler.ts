// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {DeviceEventEmitter, type EventSubscription} from 'react-native';

import {restoreServerAfterDatabaseWipe} from '@plaatfm/core/commands/remote/restore_server';
import {Events} from '@plaatfm/core/constants';
import DatabaseManager from '@plaatfm/core/database/manager';
import {attemptServerDatabaseRecovery} from '@plaatfm/core/database/recovery';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug, logError} from '@plaatfm/core/utils/log';

import type {Database} from '@nozbe/watermelondb';

type JavascriptAndNativeErrorHandler = {
    initializeErrorHandling: () => void;
};

class GlobalEventHandlerSingleton {
    JavascriptAndNativeErrorHandler: JavascriptAndNativeErrorHandler | undefined;
    private databaseCorruptionDetectedListener: EventSubscription | undefined;

    constructor() {
        this.databaseCorruptionDetectedListener = DeviceEventEmitter.addListener(
            Events.DATABASE_CORRUPTION_DETECTED,
            this.onDatabaseCorruptionDetected,
        );
    }

    init = () => {
        logDebug('GlobalEventHandler: Initializing');
        this.JavascriptAndNativeErrorHandler = require('@plaatfm/core/utils/error_handling').default;
        this.JavascriptAndNativeErrorHandler?.initializeErrorHandling();
    };

    cleanup = () => {
        this.databaseCorruptionDetectedListener?.remove();
    };

    onDatabaseCorruptionDetected = ({
        database,
        error,
        source,
    }: {
        database: Database;
        error: unknown;
        source: string;
    }) => {
        const serverUrl = DatabaseManager.getServerUrlForDatabase(database);
        if (!serverUrl) {
            logDebug('onDatabaseCorruptionDetected: skipping recovery, server URL not found', source);
            return;
        }

        attemptServerDatabaseRecovery(DatabaseManager, serverUrl, error, source, restoreServerAfterDatabaseWipe).catch(
            (recoveryError) => {
                logError('onDatabaseCorruptionDetected: unhandled recovery error', getFullErrorMessage(recoveryError));
            },
        );
    };
}

const GlobalEventHandler = new GlobalEventHandlerSingleton();
export default GlobalEventHandler;
