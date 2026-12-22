// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import DatabaseManager from '@plaatfm/core/database/manager';
import {logError, logInfo, logWarning} from '@plaatfm/core/utils/log';

const RETRY_TIME = 1000;
const MAX_RETRIES = 5;

/**
 * Ported from refs/mattermost-mobile/app/actions/local/ephemeral_mode/wipe.ts
 * (`wipeServerDatabaseWithRetry`). This app has no ephemeral-mode manager or
 * team-load store, so the wipe itself is the whole job: remove the server
 * database from disk and recreate it, retrying because the files can still be
 * held open by the just-failed database.
 */
export const wipeServerDatabaseWithRetry = async (serverUrl: string): Promise<{success: boolean}> => {
    logInfo('wipeServerDatabaseWithRetry: wipe start', serverUrl);

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
            await DatabaseManager.wipeServerData(serverUrl);
            logInfo('wipeServerDatabaseWithRetry: wipe complete', serverUrl, `attempts=${attempt + 1}`);
            return {success: true};
        } catch (error) {
            logWarning('wipeServerDatabaseWithRetry: wipe attempt failed', serverUrl, `attempt=${attempt + 1}`, error);
            if (attempt < MAX_RETRIES) {
                await new Promise((resolve) => setTimeout(resolve, RETRY_TIME));
            }
        }
    }

    logError('wipeServerDatabaseWithRetry: wipe exhausted retries', serverUrl);
    return {success: false};
};
