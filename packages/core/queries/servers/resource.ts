// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Database, Q} from '@nozbe/watermelondb';
import {of as of$} from 'rxjs';
import {switchMap} from 'rxjs/operators';

import {MM_TABLES} from '@plaatfm/core/constants/database';

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import type ResourceModel from '@plaatfm/core/database/models/server/resource';
import type {Model} from '@nozbe/watermelondb';

const {
    SERVER: {RESOURCE},
} = MM_TABLES;

export const getResourceById = async (database: Database, resourceId: string) => {
    try {
        return await database.get<ResourceModel>(RESOURCE).find(resourceId);
    } catch {
        return undefined;
    }
};

export const prepareDeleteResource = async (resource: ResourceModel): Promise<Model[]> => {
    try {
        const preparedModels: Model[] = [resource.prepareDestroyPermanently()];

        const shares = await resource.shares.fetch().catch(() => []);
        for (const share of shares) {
            preparedModels.push(share.prepareDestroyPermanently());
        }

        const resourceTags = await resource.resourceTags.fetch().catch(() => []);
        for (const resourceTag of resourceTags) {
            preparedModels.push(resourceTag.prepareDestroyPermanently());
        }

        return preparedModels;
    } catch {
        return [];
    }
};

export const observeResource = (database: Database, resourceId: string) => {
    return database
        .get<ResourceModel>(RESOURCE)
        .query(Q.where('id', resourceId), Q.take(1))
        .observe()
        .pipe(switchMap((result) => (result.length ? result[0].observe() : of$(undefined))));
};

/**
 * The cached row for a server-side item id (e.g. an SSE `itemid` /
 * `parentitemid`), regardless of the local record id. Used by the websocket
 * event handler to resolve an event's parent folder from the local database
 * before refetching it (mattermost-mobile's handler-writes-DB pattern).
 */
export const getResourceByRemoteId = async (database: Database, remoteId: string) => {
    try {
        const results = await database
            .get<ResourceModel>(RESOURCE)
            .query(Q.where('remote_id', remoteId), Q.take(1))
            .fetch();
        if (results.length) {
            return results[0];
        }
    } catch {
        // fall through to the local-id lookup
    }
    return getResourceById(database, remoteId);
};

export const queryResourcesInDrive = (database: Database, driveId: string) => {
    return database.get<ResourceModel>(RESOURCE).query(Q.where('drive_id', driveId), Q.sortBy('name', Q.asc));
};

export const queryResourcesByParent = (database: Database, driveId: string, parentRemoteId: string) => {
    return database
        .get<ResourceModel>(RESOURCE)
        .query(Q.where('drive_id', driveId), Q.where('parent_remote_id', parentRemoteId), Q.sortBy('name', Q.asc));
};

export const queryResourcesByParentPath = (database: Database, driveId: string, parentPath: string) => {
    return database
        .get<ResourceModel>(RESOURCE)
        .query(Q.where('drive_id', driveId), Q.where('parent_path', parentPath), Q.sortBy('name', Q.asc));
};

export const queryResourcesByPath = (database: Database, driveId: string, path: string) => {
    return database.get<ResourceModel>(RESOURCE).query(Q.where('drive_id', driveId), Q.where('path', path), Q.take(1));
};

export const observeResourceByPath = (database: Database, driveId: string, path: string) => {
    return queryResourcesByPath(database, driveId, path)
        .observe()
        .pipe(switchMap((result) => (result.length ? result[0].observe() : of$(undefined))));
};

/**
 * Columns the folder/trash/favorites lists render from a resource row.
 * `Query.observe()` only emits when the matching record SET changes
 * (create/delete/move-in), not when a matched record's fields change in
 * place (rename, lock, favorite) -- mattermost-mobile uses
 * `observeWithColumns` for exactly those lists, and so do we: without it a
 * rename arriving over SSE updated the database but the open list kept
 * showing the old name until remount (spec 22.2).
 */
const RESOURCE_LIST_COLUMNS = [
    'name',
    'path',
    'parent_path',
    'size',
    'etag',
    'mime_type',
    'is_folder',
    'last_modified_date_time',
    'is_favorite',
    'hidden',
    'deleted_state',
    'lock_info',
    'permissions',
    'share_types',
    'tags',
    'description',
];

export const observeResourcesByParent = (database: Database, driveId: string, parentRemoteId: string) => {
    return queryResourcesByParent(database, driveId, parentRemoteId).observeWithColumns(RESOURCE_LIST_COLUMNS);
};

export const observeResourcesByParentPath = (database: Database, driveId: string, parentPath: string) => {
    return queryResourcesByParentPath(database, driveId, parentPath).observeWithColumns(RESOURCE_LIST_COLUMNS);
};

/** Single-resource variant for viewer routes (see RESOURCE_LIST_COLUMNS above). */
export const observeResourcesByPath = (database: Database, driveId: string, path: string) => {
    return queryResourcesByPath(database, driveId, path).observeWithColumns(RESOURCE_LIST_COLUMNS);
};

export const queryFavoriteResources = (database: Database) => {
    return database.get<ResourceModel>(RESOURCE).query(Q.where('is_favorite', true), Q.sortBy('name', Q.asc));
};

export const observeFavoriteResources = (database: Database) => {
    return queryFavoriteResources(database).observeWithColumns(RESOURCE_LIST_COLUMNS);
};

export const queryResourcesByIds = (database: Database, ids: string[]) => {
    return database.get<ResourceModel>(RESOURCE).query(Q.where('id', Q.oneOf(ids)));
};

export const queryTrashResources = (database: Database, driveId: string) => {
    return database
        .get<ResourceModel>(RESOURCE)
        .query(Q.where('drive_id', driveId), Q.where('deleted_state', 'trashed'), Q.sortBy('name', Q.asc));
};

export const observeTrashResources = (database: Database, driveId: string) => {
    return queryTrashResources(database, driveId).observeWithColumns(RESOURCE_LIST_COLUMNS);
};

/**
 * Received shares ("Shared with me") are Graph jail items: the wrapper row
 * carries the recipient's jail item and `remote_item` holds the owner's item
 * (its name/permissions render the row). Only the write-through
 * `fetchSharedWithMe` produces such rows, and it prunes rows the server no
 * longer reports, so `remote_item` non-null is exactly the with-me list --
 * the screen observes it instead of loading mount-only `fetchOnly` state, so
 * a share arriving or being revoked over SSE updates the open view without a
 * reload (spec 22.4). `raw_json`/`remote_item` are observed because the
 * screen maps rows from the raw payload (`shareToResource`): sharer info
 * lives in `remoteItem.permissions`, outside the list columns above.
 */
const SHARED_WITH_ME_COLUMNS = [...RESOURCE_LIST_COLUMNS, 'remote_item', 'raw_json'];

export const querySharedWithMeResources = (database: Database) => {
    return database.get<ResourceModel>(RESOURCE).query(Q.where('remote_item', Q.notEq(null)), Q.sortBy('name', Q.asc));
};

export const observeSharedWithMeResources = (database: Database) => {
    return querySharedWithMeResources(database).observeWithColumns(SHARED_WITH_ME_COLUMNS);
};

/**
 * Outgoing shares ("Shared with others" / "Shared via link") are the owner's
 * own items, so `fetchSharedByMe` upserts them into the SAME resource rows
 * the folder lists use -- there is no jail-style wrapper row to key on. The
 * discriminator is the Graph `permissions` relation those items always carry
 * (upstream `GetSharedByMe`: "always include the `permissions` relation"):
 * a Graph write stores an array of permission objects there, while a WebDAV
 * folder listing stores its permission-letters string. A row is therefore a
 * shared-by-me candidate only while `permissions` is a non-empty array, and
 * never when it is a received-share jail row (`remote_item` set), whose
 * permissions belong to the sharer. WatermelonDB cannot query "JSON column
 * is an array", so the query takes every row with a permissions value and
 * the screens/fetch prune filter through `isSharedByMeRow`.
 */
export const isSharedByMeRow = (model: ResourceModel): boolean => {
    const permissions: unknown = model.permissions;
    return Array.isArray(permissions) && permissions.length > 0 && !model.remoteItem;
};

const SHARED_BY_ME_COLUMNS = [...RESOURCE_LIST_COLUMNS, 'remote_item', 'raw_json'];

export const querySharedByMeResources = (database: Database) => {
    return database.get<ResourceModel>(RESOURCE).query(Q.where('permissions', Q.notEq(null)), Q.sortBy('name', Q.asc));
};

export const observeSharedByMeResources = (database: Database) => {
    return querySharedByMeResources(database).observeWithColumns(SHARED_BY_ME_COLUMNS);
};

export async function prepareResources(
    operator: ServerDataOperator,
    resources: Record<string, any>[],
): Promise<ResourceModel[]> {
    return operator.handleResources({resources, prepareRecordsOnly: true});
}
