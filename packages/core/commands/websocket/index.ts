// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {fetchAppEntryData} from '@plaatfm/core/commands/remote/entry';
import {
    fetchFavorites,
    fetchResourcesByPath,
    fetchSharedByMe,
    fetchSharedWithMe,
    fetchTrash,
} from '@plaatfm/core/commands/remote/resource';
import DatabaseManager from '@plaatfm/core/database/manager';
import {queryAllDrives} from '@plaatfm/core/queries/servers/drive';
import {queryResourcesInDrive} from '@plaatfm/core/queries/servers/resource';
import {logDebug} from '@plaatfm/core/utils/log';

/**
 * Refetches the lists the database already holds rows for: every folder the
 * user has visited (by cached `parent_path`), the user's trash, favorites
 * and the share lists. Events missed while the stream was down or the app
 * was in the background are not replayed, so this sweep is what converges
 * the observed database to the server's state afterwards (spec 22.5/22.6).
 * Remote actions report failures as `{error}` instead of throwing.
 *
 * There is only one trash directory per user (the personal drive's), so
 * trash is fetched once for that drive — never per-drive: share and
 * mountpoint drives have no trash directory, and the server answers
 * `ListRecycle: Unimplemented` for their trash-bin URLs.
 */
async function resyncCachedLists(serverUrl: string) {
    let database;
    try {
        ({database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl));
    } catch (error) {
        logDebug('error resyncing cached lists', error);
        return;
    }

    const drives = await queryAllDrives(database).fetch();
    for (const drive of drives) {
        const resources = await queryResourcesInDrive(database, drive.id).fetch();
        const parentPaths = new Set<string>();
        for (const resource of resources) {
            if (resource.parentPath) {
                parentPaths.add(resource.parentPath);
            }
        }
        for (const path of parentPaths) {
            await fetchResourcesByPath(serverUrl, drive.id, path);
        }
    }
    const personalDrive = drives.find((drive) => drive.driveType === 'personal');
    if (personalDrive) {
        await fetchTrash(serverUrl, personalDrive.id);
    }
    await fetchFavorites(serverUrl);
    await fetchSharedWithMe(serverUrl);
    await fetchSharedByMe(serverUrl);
}

/**
 * Shared reconnect body, mirroring mattermost-mobile's `doReconnect`: pull
 * the entry data every screen observes, then resync the cached lists.
 */
async function doReconnect(serverUrl: string) {
    const entry = await fetchAppEntryData(serverUrl);
    if ('error' in entry && entry.error) {
        return entry.error;
    }
    try {
        await resyncCachedLists(serverUrl);
    } catch (error) {
        logDebug('error resyncing cached lists on reconnect', error);
    }
    return undefined;
}

/**
 * First connection to a server (app boot, sign-in, server switch): pull the
 * server data every screen observes into that server's database. Mattermost
 * does the same from its websocket first-connect handler (`entry()`), which is
 * where its layout gets capabilities/roles from.
 */
export async function handleFirstConnect(serverUrl: string, _groupLabel?: string) {
    return doReconnect(serverUrl);
}

/**
 * The stream reconnected after a drop: events published while it was down
 * were lost, so re-pull the entry data and resync the cached lists
 * (mattermost-mobile's `handleReconnect` shape).
 */
export async function handleReconnect(serverUrl: string, _groupLabel?: string) {
    return doReconnect(serverUrl);
}
