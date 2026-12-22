// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {isDatabaseCorruptionError} from '@plaatfm/core/utils/database_errors';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug, logError, logInfo, logWarning} from '@plaatfm/core/utils/log';

/**
 * The slice of DatabaseManager recovery needs. Structural, and passed in, so
 * the manager can call recovery without the two importing each other.
 */
type RecoveryDatabaseManager = {
    serverDatabases: Record<string, unknown>;
    wipeServerData: (serverUrl: string) => Promise<void>;
};

/** Re-syncs the recreated database from the server. Omitted while the database is still being created. */
type Resync = (serverUrl: string) => Promise<{error?: unknown}>;

const MAX_RECOVERY_ATTEMPTS = 1;
const RECOVERY_WINDOW_MS = 5 * 60 * 1000;

const recoveryInProgress = new Set<string>();
const recoveryState = new Map<string, {count: number; windowStart: number}>();

function canAttemptRecovery(serverUrl: string): boolean {
    const now = Date.now();
    const state = recoveryState.get(serverUrl);

    if (!state || now - state.windowStart > RECOVERY_WINDOW_MS) {
        return true;
    }

    return state.count < MAX_RECOVERY_ATTEMPTS;
}

function recordRecoveryAttempt(serverUrl: string): void {
    const now = Date.now();
    const state = recoveryState.get(serverUrl);

    if (!state || now - state.windowStart > RECOVERY_WINDOW_MS) {
        recoveryState.set(serverUrl, {count: 1, windowStart: now});
        return;
    }

    recoveryState.set(serverUrl, {count: state.count + 1, windowStart: state.windowStart});
}

export function resetDatabaseRecoveryStateForTests(): void {
    if (!__DEV__) {
        return;
    }

    recoveryInProgress.clear();
    recoveryState.clear();
}

/**
 * Ported from refs/mattermost-mobile/app/database/recovery/index.ts.
 *
 * A corrupted server database is wiped and recreated, then re-synced from the
 * server. Every attempt is recorded per server URL so a database that gets
 * corrupted again right after being recreated cannot send the app into an
 * endless wipe/recover loop.
 */
export async function attemptServerDatabaseRecovery(
    manager: RecoveryDatabaseManager,
    serverUrl: string,
    error: unknown,
    source: string,
    resync?: Resync,
): Promise<boolean> {
    if (!isDatabaseCorruptionError(error)) {
        return false;
    }

    if (recoveryInProgress.has(serverUrl)) {
        logWarning('attemptServerDatabaseRecovery: recovery already in progress', serverUrl, source);
        return false;
    }

    if (!canAttemptRecovery(serverUrl)) {
        logError(
            'attemptServerDatabaseRecovery: recovery loop detected, giving up',
            serverUrl,
            source,
            getFullErrorMessage(error),
        );
        return false;
    }

    recoveryInProgress.add(serverUrl);

    // All attemps should be recorded to avoid entering a loop if the database
    // gets corrupted when getting recreated.
    recordRecoveryAttempt(serverUrl);

    try {
        logError('attemptServerDatabaseRecovery: corruption detected', serverUrl, source, getFullErrorMessage(error));
        await manager.wipeServerData(serverUrl);
        logInfo('attemptServerDatabaseRecovery: database wiped and recreated', serverUrl, source);

        if (!manager.serverDatabases[serverUrl]) {
            logDebug('attemptServerDatabaseRecovery: database not found after wipe', serverUrl, source);
            return true;
        }

        if (resync) {
            const {error: resyncError} = await resync(serverUrl);
            if (resyncError) {
                logError(
                    'attemptServerDatabaseRecovery: re-sync failed after recovery',
                    serverUrl,
                    source,
                    getFullErrorMessage(resyncError),
                );
            }
        }

        return true;
    } catch (recoveryError) {
        logError(
            'attemptServerDatabaseRecovery: recovery failed',
            serverUrl,
            source,
            getFullErrorMessage(recoveryError),
        );
        return false;
    } finally {
        recoveryInProgress.delete(serverUrl);
    }
}
