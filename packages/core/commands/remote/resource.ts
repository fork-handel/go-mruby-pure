// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Q} from '@nozbe/watermelondb';

import {MM_TABLES} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';
import {dedupeName} from '@plaatfm/core/upload/resolveConflicts';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {
    getResourceById,
    isSharedByMeRow,
    prepareDeleteResource,
    querySharedByMeResources,
    querySharedWithMeResources,
} from '@plaatfm/core/queries/servers/resource';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {safeParseJSON} from '@plaatfm/core/utils/helpers';
import {parentPath} from '@plaatfm/core/utils/path';
import {logDebug} from '@plaatfm/core/utils/log';

import type {Model} from '@nozbe/watermelondb';
import type ResourceModel from '@plaatfm/core/database/models/server/resource';

export const fetchDriveItem = async (serverUrl: string, driveId: string, itemId: string, fetchOnly = false) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const item = await client.getDriveItem(driveId, itemId);
        if (!fetchOnly && item) {
            await operator.handleResources({
                resources: [item as unknown as Record<string, any>],
                prepareRecordsOnly: false,
            });
        }
        return {item};
    } catch (error) {
        logDebug('error on fetchDriveItem', getFullErrorMessage(error));
        return {error};
    }
};

/** One resource by path (a PROPFIND on it), e.g. to open a file that was just created. */
export const statResource = async (serverUrl: string, driveId: string, path: string) => {
    try {
        const resource = await NetworkManager.getClient(serverUrl).stat(driveId, path);
        return {resource};
    } catch (error) {
        logDebug('error on statResource', getFullErrorMessage(error));
        return {error};
    }
};

export const fetchResourcesByPath = async (serverUrl: string, driveId: string, path = '/', fetchOnly = false) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator, database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        logDebug('fetchResourcesByPath: requesting folder', driveId, path);
        const {self, children} = await client.list(driveId, path);
        logDebug('fetchResourcesByPath: received folder', driveId, path, children.length);
        const raws = [self, ...children]
            .filter(Boolean)
            .map((r) => ({...(r as unknown as Record<string, any>), drive_id: driveId}));
        if (!fetchOnly) {
            // depth 1 lists the whole folder, so a row under it that the server
            // no longer reports is gone -- deleted, moved or renamed. Keeping it
            // leaves a file in the database that cannot be opened.
            const serverIds = new Set(children.map((child) => child.id));
            const existing = await database
                .get<ResourceModel>(MM_TABLES.SERVER.RESOURCE)
                .query(Q.where('drive_id', driveId), Q.where('parent_path', path))
                .fetch();
            const toRemove = existing.filter((record) => !serverIds.has(record.remoteId));

            const models: Model[] = [];
            if (raws.length) {
                const prepared = await operator.handleResources({resources: raws, prepareRecordsOnly: true});
                models.push(...prepared);
            }
            for (const record of toRemove) {
                models.push(...(await prepareDeleteResource(record)));
            }
            if (models.length) {
                await operator.batchRecords(models, 'fetchResourcesByPath');
            }
        }
        logDebug('fetchResourcesByPath: stored folder', driveId, path);
        return {self, children};
    } catch (error) {
        logDebug('error on fetchResourcesByPath', getFullErrorMessage(error));
        return {error};
    }
};

export const fetchTrash = async (serverUrl: string, driveId: string, fetchOnly = false) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator, database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const items = await client.listTrash(driveId);
        const raws = items.map((r) => ({
            ...(r as unknown as Record<string, any>),
            drive_id: driveId,
            deleted_state: 'trashed',
        }));
        if (!fetchOnly) {
            const trashedIds = new Set(items.map((item) => item.id));
            const existing = await database
                .get<ResourceModel>(MM_TABLES.SERVER.RESOURCE)
                .query(Q.where('drive_id', driveId), Q.where('deleted_state', 'trashed'))
                .fetch();

            const toRemove = existing.filter((r) => !trashedIds.has(r.id));
            const models: Model[] = [];

            if (raws.length) {
                const prepared = await operator.handleResources({resources: raws, prepareRecordsOnly: true});
                models.push(...prepared);
            }

            for (const record of toRemove) {
                models.push(...(await prepareDeleteResource(record)));
            }

            if (models.length) {
                await operator.batchRecords(models, 'fetchTrash');
            }
        }
        return {items};
    } catch (error) {
        logDebug('error on fetchTrash', getFullErrorMessage(error));
        return {error};
    }
};

export const fetchSharedWithMe = async (serverUrl: string, fetchOnly = false) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator, database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const items = await client.getSharedWithMe();
        if (!fetchOnly) {
            // The server's list is authoritative: a cached jail row it no
            // longer reports was revoked (or the share was deleted), so
            // prune it -- upsert-only left revoked shares in the database
            // (and in the observing with-me view) forever. The prune must
            // run even for an empty list. Same diff-and-batch shape as
            // fetchTrash; identity is the local row id, which the resource
            // transformer sets to the server item id on create.
            const serverIds = new Set(items.map((item) => item.id));
            const existing = await querySharedWithMeResources(database).fetch();
            const toRemove = existing.filter((r) => !serverIds.has(r.id));
            const models: Model[] = [];

            if (items.length) {
                const prepared = await operator.handleResources({
                    resources: items as unknown as Record<string, any>[],
                    prepareRecordsOnly: true,
                });
                models.push(...prepared);
            }

            for (const record of toRemove) {
                models.push(...(await prepareDeleteResource(record)));
            }

            if (models.length) {
                await operator.batchRecords(models, 'fetchSharedWithMe');
            }
        }
        return {items};
    } catch (error) {
        logDebug('error on fetchSharedWithMe', getFullErrorMessage(error));
        return {error};
    }
};

export const fetchSharedByMe = async (serverUrl: string, fetchOnly = false) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator, database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const items = await client.getSharedByMe();
        if (!fetchOnly) {
            // The server's list is authoritative, as in fetchSharedWithMe --
            // but outgoing-share items are the owner's own resources (the
            // same rows folder listings write), so a row the server no
            // longer reports as shared must lose its Graph `permissions`
            // relation, NOT be destroyed: the file still exists in its
            // folder. That is the fetchFavorites shape (unfavorite in
            // place) rather than the with-me prune (destroy the jail row).
            // `raw_json` is rewritten alongside the column so consumers
            // mapping the raw payload see the same cleared state. Runs even
            // for an empty list.
            const serverIds = new Set(items.map((item) => item.id));
            const existing = await querySharedByMeResources(database).fetch();
            const toUnshare = existing.filter((r) => isSharedByMeRow(r) && !serverIds.has(r.remoteId || r.id));
            const models: Model[] = [];

            if (items.length) {
                const prepared = await operator.handleResources({
                    resources: items as unknown as Record<string, any>[],
                    prepareRecordsOnly: true,
                });
                models.push(...prepared);
            }

            for (const record of toUnshare) {
                models.push(
                    record.prepareUpdate((r) => {
                        r.permissions = [];
                        const raw = safeParseJSON<Record<string, any>>(r.rawJson) ?? {};
                        r.rawJson = JSON.stringify({...raw, permissions: []});
                    }),
                );
            }

            if (models.length) {
                await operator.batchRecords(models, 'fetchSharedByMe');
            }
        }
        return {items};
    } catch (error) {
        logDebug('error on fetchSharedByMe', getFullErrorMessage(error));
        return {error};
    }
};

export const fetchFavorites = async (serverUrl: string, fetchOnly = false) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator, database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const items = await client.getFavorites();
        if (!fetchOnly) {
            const favoriteIds = new Set(items.map((item) => item.id));
            const existing = await database
                .get<ResourceModel>(MM_TABLES.SERVER.RESOURCE)
                .query(Q.where('is_favorite', true))
                .fetch();

            const toUnfavorite = existing.filter((r) => !favoriteIds.has(r.id));
            const models: Model[] = [];

            if (items.length) {
                const prepared = await operator.handleResources({
                    resources: items as unknown as Record<string, any>[],
                    prepareRecordsOnly: true,
                });
                models.push(...prepared);
            }

            for (const record of toUnfavorite) {
                models.push(
                    record.prepareUpdate((r) => {
                        r.isFavorite = false;
                    }),
                );
            }

            if (models.length) {
                await operator.batchRecords(models, 'fetchFavorites');
            }
        }
        return {items};
    } catch (error) {
        logDebug('error on fetchFavorites', getFullErrorMessage(error));
        return {error};
    }
};

export const createFolderPath = async (serverUrl: string, driveId: string, path: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        await client.mkcol(driveId, path);
        return {path};
    } catch (error) {
        logDebug('error on createFolderPath', getFullErrorMessage(error));
        return {error};
    }
};

export const createFolder = async (serverUrl: string, driveId: string, path: string) => {
    const {error} = await createFolderPath(serverUrl, driveId, path);
    if (error) {
        return {error};
    }
    return fetchResourcesByPath(serverUrl, driveId, path);
};

export const deleteResource = async (serverUrl: string, driveId: string, path: string, resourceId?: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {database, operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        await client.remove(driveId, path);
        if (resourceId) {
            const resource = await getResourceById(database, resourceId);
            if (resource) {
                await operator.batchRecords(await prepareDeleteResource(resource), 'deleteResource');
            }
        }
        return {path};
    } catch (error) {
        logDebug('error on deleteResource', getFullErrorMessage(error));
        return {error};
    }
};

export const resourceExists = async (serverUrl: string, driveId: string, path: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        return {exists: await client.exists(driveId, path)};
    } catch (error) {
        logDebug('error on resourceExists', getFullErrorMessage(error));
        return {error};
    }
};

export const moveResource = async (serverUrl: string, driveId: string, from: string, to: string, overwrite = false) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        await client.move(driveId, from, to, overwrite);
        await Promise.all(
            [...new Set([parentPath(from), parentPath(to)])].map((p) => fetchResourcesByPath(serverUrl, driveId, p)),
        );
        return {from, to};
    } catch (error) {
        logDebug('error on moveResource', getFullErrorMessage(error));
        return {error};
    }
};

export const copyResource = async (serverUrl: string, driveId: string, from: string, to: string, overwrite = false) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        await client.copy(driveId, from, to, overwrite);
        await fetchResourcesByPath(serverUrl, driveId, parentPath(to));
        return {from, to};
    } catch (error) {
        logDebug('error on copyResource', getFullErrorMessage(error));
        return {error};
    }
};

/** Copies a resource next to itself under the first free "name (n).ext". */
export const duplicateResource = async (serverUrl: string, driveId: string, path: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const parent = parentPath(path);
        const {children} = await client.list(driveId, parent);
        const name = path.split('/').filter(Boolean).pop() ?? '';
        const copyName = dedupeName(name, new Set(children.map((child) => child.name)));
        const to = `${parent === '/' ? '' : parent}/${copyName}`;
        await client.copy(driveId, path, to, false);
        await fetchResourcesByPath(serverUrl, driveId, parent);
        return {from: path, to};
    } catch (error) {
        logDebug('error on duplicateResource', getFullErrorMessage(error));
        return {error};
    }
};

export const restoreResource = async (
    serverUrl: string,
    driveId: string,
    id: string,
    to: string,
    overwrite = false,
) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        await client.restore(driveId, id, to, overwrite);
        return {id, to};
    } catch (error) {
        logDebug('error on restoreResource', getFullErrorMessage(error));
        return {error};
    }
};

export const emptyTrash = async (serverUrl: string, driveId: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        await client.emptyTrash(driveId);
        return {driveId};
    } catch (error) {
        logDebug('error on emptyTrash', getFullErrorMessage(error));
        return {error};
    }
};

export const followDriveItem = async (serverUrl: string, itemId: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        await client.followDriveItem(itemId);
        return {itemId};
    } catch (error) {
        logDebug('error on followDriveItem', getFullErrorMessage(error));
        return {error};
    }
};

export const unfollowDriveItem = async (serverUrl: string, itemId: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        await client.unfollowDriveItem(itemId);
        return {itemId};
    } catch (error) {
        logDebug('error on unfollowDriveItem', getFullErrorMessage(error));
        return {error};
    }
};

export const copyResourceAcrossDrives = async (
    serverUrl: string,
    fromDriveId: string,
    from: string,
    toDriveId: string,
    to: string,
) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        await client.copyCrossDrive(fromDriveId, from, toDriveId, to);
        await fetchResourcesByPath(serverUrl, toDriveId, to.replace(/\/[^/]*$/, '') || '/');
        return {from, to};
    } catch (error) {
        logDebug('error on copyResourceAcrossDrives', getFullErrorMessage(error));
        return {error};
    }
};

export const deleteTrashedResource = async (serverUrl: string, driveId: string, resourceId: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {database, operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        await client.doFetch(client.getDavUrl(client.joinPath('spaces', 'trash-bin', driveId, resourceId)), {
            method: 'delete',
        } as any);
        const resource = await getResourceById(database, resourceId);
        if (resource) {
            await operator.batchRecords(await prepareDeleteResource(resource), 'deleteTrashedResource');
        }
        await fetchTrash(serverUrl, driveId);
        return {resourceId};
    } catch (error) {
        logDebug('error on deleteTrashedResource', getFullErrorMessage(error));
        return {error};
    }
};
