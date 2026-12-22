// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {fetchDrives} from '@plaatfm/core/commands/remote/drive';
import {
    fetchFavorites,
    fetchResourcesByPath,
    fetchSharedByMe,
    fetchSharedWithMe,
    fetchTrash,
} from '@plaatfm/core/commands/remote/resource';
import {logout} from '@plaatfm/core/commands/remote/session';
import {MESSAGE_TYPE, type ServerEvent} from '@plaatfm/core/client/rest/sse';
import DatabaseManager from '@plaatfm/core/database/manager';
import {getDriveById, queryDrivesByType} from '@plaatfm/core/queries/servers/drive';
import {getResourceByRemoteId} from '@plaatfm/core/queries/servers/resource';
import {showMessage} from '@plaatfm/core/store/messages_store';
import {logDebug} from '@plaatfm/core/utils/log';

/** The file-event payload fields (opencloud-web's `sseEventSchema`). */
type FileEventData = {
    itemid?: string;
    parentitemid?: string;
    spaceid?: string;
    initiatorid?: string;
};

const FOLDER_EVENTS: string[] = [
    MESSAGE_TYPE.FILE_LOCKED,
    MESSAGE_TYPE.FILE_UNLOCKED,
    MESSAGE_TYPE.FILE_TOUCHED,
    MESSAGE_TYPE.ITEM_RENAMED,
    MESSAGE_TYPE.ITEM_MOVED,
    MESSAGE_TYPE.ITEM_FAVORITE_ADDED,
    MESSAGE_TYPE.ITEM_FAVORITE_REMOVED,
    MESSAGE_TYPE.FOLDER_CREATED,
    MESSAGE_TYPE.POSTPROCESSING_FINISHED,
];
const TRASH_EVENTS: string[] = [MESSAGE_TYPE.ITEM_TRASHED, MESSAGE_TYPE.ITEM_RESTORED];
const SPACE_EVENTS: string[] = [
    MESSAGE_TYPE.SPACE_CREATED,
    MESSAGE_TYPE.SPACE_DISABLED,
    MESSAGE_TYPE.SPACE_ENABLED,
    MESSAGE_TYPE.SPACE_DELETED,
    MESSAGE_TYPE.SPACE_MEMBER_ADDED,
    MESSAGE_TYPE.SPACE_MEMBER_REMOVED,
    MESSAGE_TYPE.SPACE_SHARE_UPDATED,
];
const SHARE_EVENTS: string[] = [MESSAGE_TYPE.SHARE_CREATED, MESSAGE_TYPE.SHARE_REMOVED, MESSAGE_TYPE.SHARE_UPDATED];
const LINK_EVENTS: string[] = [MESSAGE_TYPE.LINK_CREATED, MESSAGE_TYPE.LINK_REMOVED, MESSAGE_TYPE.LINK_UPDATED];

const normalizeFolderPath = (path: string | undefined): string => (path && path !== '/' ? path : '/');

/**
 * Resolves the folder an event belongs to from the local database: the
 * event's parent row if it is cached, else the item's own cached parent,
 * else the event space's root. `itemid`/`parentitemid` are server item ids,
 * so they are matched against the rows' remote ids.
 */
async function resolveEventFolders(
    serverUrl: string,
    data: FileEventData,
): Promise<Array<{driveId: string; path: string}>> {
    const folders: Array<{driveId: string; path: string}> = [];
    const seen = new Set<string>();
    const add = (driveId: string | undefined, path: string | undefined) => {
        if (!driveId) {
            return;
        }
        const folder = {driveId, path: normalizeFolderPath(path)};
        const key = `${folder.driveId}\n${folder.path}`;
        if (!seen.has(key)) {
            seen.add(key);
            folders.push(folder);
        }
    };

    try {
        const {database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);

        const item = data.itemid ? await getResourceByRemoteId(database, data.itemid) : undefined;
        const parent = data.parentitemid ? await getResourceByRemoteId(database, data.parentitemid) : undefined;

        if (parent) {
            add(parent.driveId, parent.path);
        }
        if (item) {
            // For a move, `parentitemid` is the NEW parent; the item's cached
            // `parentPath` is still the old one, so refetch both: the new
            // listing upserts the row under its new parent, the old listing
            // then drops it.
            add(item.driveId, item.parentPath ?? parent?.path);
        }
        if (!folders.length && data.spaceid) {
            const drive = await getDriveById(database, data.spaceid);
            if (drive) {
                add(drive.id, '/');
            }
        }
    } catch (error) {
        logDebug('error resolving websocket event folder', error);
    }
    return folders;
}

/**
 * Refetches the folder(s) a file event touches into the server database.
 * Screens observe the database (`observeResourcesByParentPath`), so the
 * write is what makes another open view converge without a reload -- the
 * mattermost-mobile websocket pattern (handler writes the DB, screens
 * observe), applied to OpenCloud's SSE file events the way opencloud-web's
 * SSE handlers upsert/remove resources for the same events.
 */
/**
 * There is only one trash directory per user (the personal drive's), so a
 * trash/restore event refetches that one trash — never the trash-bin of
 * the drive the event came from (share/mountpoint drives have none, and
 * the server answers ListRecycle: Unimplemented for them).
 */
async function fetchPersonalTrash(serverUrl: string) {
    try {
        const {database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const [personal] = await queryDrivesByType(database, 'personal').fetch();
        if (personal) {
            await fetchTrash(serverUrl, personal.id);
        }
    } catch (error) {
        logDebug('error resolving personal drive for trash fetch', error);
    }
}

async function handleFileEvent(serverUrl: string, type: string, data: FileEventData) {
    const folders = await resolveEventFolders(serverUrl, data);
    for (const folder of folders) {
        await fetchResourcesByPath(serverUrl, folder.driveId, folder.path);
    }
    if (TRASH_EVENTS.includes(type)) {
        await fetchPersonalTrash(serverUrl);
    }
    if (type === MESSAGE_TYPE.ITEM_FAVORITE_ADDED || type === MESSAGE_TYPE.ITEM_FAVORITE_REMOVED) {
        await fetchFavorites(serverUrl);
    }
}

/**
 * Dispatches one server-pushed event. The OpenCloud transport is SSE
 * (`subscribeToServerEvents`), whose events carry the same `{type, data}` shape
 * this dispatcher handles.
 */
export async function handleServerEvent(serverUrl: string, event: ServerEvent) {
    if (event.type === MESSAGE_TYPE.NOTIFICATION) {
        const data = event.data as {notification_id?: string; subject?: string; message?: string} | undefined;
        if (!data?.notification_id) return;
        showMessage({title: data.subject ?? '', desc: data.message});
        return;
    }

    if (event.type === MESSAGE_TYPE.BACKCHANNEL_LOGOUT) {
        // Server ended the session (backchannel logout). The server already
        // invalidated it, so skip the server-side logout call and just tear down
        // locally (mirrors mattermost-mobile's session-expiry path).
        void logout(serverUrl, undefined, {skipServerLogout: true});
        return;
    }

    // The GTK shell keeps a sync root of its own (linux's Openvfs::Mount),
    // and the page is the only thing subscribed to this stream. Without this it
    // only notices a remote change on its next poll.
    if (
        FOLDER_EVENTS.includes(event.type) ||
        TRASH_EVENTS.includes(event.type) ||
        SPACE_EVENTS.includes(event.type) ||
        SHARE_EVENTS.includes(event.type) ||
        LINK_EVENTS.includes(event.type)
    ) {
        (globalThis as {__plaatChanged?: () => void}).__plaatChanged?.();
    }

    if (FOLDER_EVENTS.includes(event.type) || TRASH_EVENTS.includes(event.type)) {
        await handleFileEvent(serverUrl, event.type, (event.data ?? {}) as FileEventData);
    }

    if (SHARE_EVENTS.includes(event.type) || LINK_EVENTS.includes(event.type)) {
        // The shared-with-me/by-me lists are fetched into the database here.
        // The with-me screen observes those rows, so the write updates the
        // open view without a reload (spec 22.4).
        await fetchSharedWithMe(serverUrl);
        await fetchSharedByMe(serverUrl);
    }

    if (SPACE_EVENTS.includes(event.type)) {
        await fetchDrives(serverUrl);
    }
}
