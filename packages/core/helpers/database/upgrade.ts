// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {getLastInstalledVersion} from '@plaatfm/core/queries/app/info';
import {logError, logInfo} from '@plaatfm/core/utils/log';

import type InfoModel from '@plaatfm/core/database/models/app/info';
import type {Database} from '@nozbe/watermelondb';

/**
 * The slice of DatabaseManager this upgrade path needs. Kept structural so the
 * upgrade helper does not import the manager (mattermost does the same through
 * `types/database/manager.ts`).
 */
type UpgradeDatabaseManager = {
    appDatabase?: {database: Database};
    serverDatabases: Record<string, unknown>;
    deleteServerDatabaseFiles: (serverUrl: string) => Promise<void>;
};

/**
 * Ported from refs/mattermost-mobile/app/helpers/database/upgrade.ts.
 *
 * Runs before the server databases are opened. If the app was updated since
 * the last recorded launch, a pre-4.5.0 database (Mattermost 2.0.0, build
 * < 450) is removed so it is recreated with the current schema instead of
 * failing to migrate.
 */
export async function beforeUpgrade(
    this: UpgradeDatabaseManager,
    serverUrls: string[],
    versionNumber: string | null,
    buildNumber: string | null,
) {
    const info = await getLastInstalledVersion(this.appDatabase?.database);
    const manager: UpgradeDatabaseManager | undefined = this.serverDatabases ? this : undefined;
    if (
        manager &&
        serverUrls.length &&
        info &&
        (versionNumber !== info.versionNumber || buildNumber !== info.buildNumber)
    ) {
        await beforeUpgradeTo450(manager, serverUrls, info);
    }
}

async function beforeUpgradeTo450(manager: UpgradeDatabaseManager, serverUrls: string[], info: InfoModel) {
    try {
        const buildNumber = parseInt(info.buildNumber, 10);
        if (info.versionNumber === '2.0.0' && buildNumber < 450) {
            for await (const serverUrl of serverUrls) {
                logInfo('Remove database before upgrading for', serverUrl);
                await manager.deleteServerDatabaseFiles(serverUrl);
            }
        }
    } catch (e) {
        logError('Error running the upgrade before build 450', e);
    }
}
