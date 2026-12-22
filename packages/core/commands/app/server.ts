// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import DatabaseManager from '@plaatfm/core/database/manager';
import SecurityManager from '@plaatfm/core/managers/security_manager';
import {publishSession} from '@plaatfm/core/managers/shell_bridge';
import {getServer} from '@plaatfm/core/queries/app/servers';
import {logError} from '@plaatfm/core/utils/log';

/**
 * Switch to an existing server: make its database active and tell the shell
 * which session is now in front. Ported from mattermost-mobile's
 * `switchToServer` (`app/actions/app/server.ts`): UI calls the action, the
 * action owns the manager writes. The pre-checks run here; the
 * `ACTIVE_SERVER_CHANGED` listener in SecurityManager re-applies the same
 * policies with the skip flags passed through, so the user is not prompted twice.
 */
export async function switchToServer(serverUrl: string, callback?: () => void): Promise<boolean> {
    const server = await getServer(serverUrl);
    if (!server) {
        logError(`Switch to Server with url ${serverUrl} not found`);
        callback?.();
        return false;
    }

    if (server.lastActiveAt) {
        const isJailbroken = await SecurityManager.isDeviceJailbroken(server.url);
        if (isJailbroken) {
            callback?.();
            return false;
        }

        const authenticated = await SecurityManager.authenticateWithBiometricsIfNeeded(server.url);
        if (authenticated) {
            await DatabaseManager.setActiveServerDatabase(server.url, {
                skipJailbreakCheck: true,
                skipBiometricCheck: true,
                forceSwitch: false,
            });
            await publishSession(server.url);
            callback?.();
            return true;
        }
    }
    callback?.();
    return false;
}
