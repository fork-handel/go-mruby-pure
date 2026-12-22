// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import DatabaseManager from '@plaatfm/core/database/manager';
import {getAllServerCredentials, removeServerCredentials} from '@plaatfm/core/utils/credentials';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {logWarning} from '@plaatfm/core/utils/log';

export async function findSession(
    _serverUrl: string,
    _sessions: Array<{id: string; device_id?: string; props?: {csrf?: string; os?: string}}>,
) {
    // Session lookup by device/csrf is not wired for plaat.fm; return undefined.
    return undefined;
}

export const cancelAllSessionNotifications = async () => {
    try {
        const serverCredentials = await getAllServerCredentials();
        for (const {serverUrl} of serverCredentials) {
            await cancelSessionNotification(serverUrl);
        }
    } catch (error) {
        logWarning('cancelAllSessionNotifications', error);
    }
};

export const cancelSessionNotification = async (_serverUrl: string) => {
    // Push-notification session expiry is not wired for plaat.fm.
    return {};
};

export const terminateSession = async (serverUrl: string, removeServer: boolean) => {
    const errors: Array<{operation: string; error: unknown}> = [];

    const safeExecute = async (operation: string, fn: () => Promise<unknown>, critical = true) => {
        try {
            const result = await fn();
            if (
                result &&
                typeof result === 'object' &&
                'error' in result &&
                (result as {error?: unknown}).error &&
                critical
            ) {
                errors.push({operation, error: (result as {error: unknown}).error});
            }
        } catch (error) {
            if (critical) {
                errors.push({operation, error});
            } else {
                logWarning(`terminateSession: ${operation} failed (non-critical)`, error);
            }
        }
    };

    await safeExecute(
        'cancelSessionNotification',
        async () => {
            await cancelSessionNotification(serverUrl);
        },
        false,
    );

    await safeExecute('removeServerCredentials', async () => {
        await removeServerCredentials(serverUrl);
    });

    await safeExecute('invalidateNetworkClient', async () => {
        NetworkManager.invalidateClient(serverUrl);
    });

    await safeExecute('databaseOperation', async () => {
        if (removeServer) {
            await DatabaseManager.destroyServerDatabase(serverUrl);
        } else {
            await DatabaseManager.deleteServerDatabase(serverUrl);
        }
    });

    return {error: errors.length ? errors : undefined};
};
