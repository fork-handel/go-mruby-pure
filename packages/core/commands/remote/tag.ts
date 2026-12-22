// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import DatabaseManager from '@plaatfm/core/database/manager';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {prepareDeleteTag, queryAllTags} from '@plaatfm/core/queries/servers/tag';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';
import {MM_TABLES} from '@plaatfm/core/constants/database';

import type {Model} from '@nozbe/watermelondb';
import type ResourceModel from '@plaatfm/core/database/models/server/resource';

export const fetchTags = async (serverUrl: string, fetchOnly = false) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator, database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const tags = await client.getTags();
        if (!fetchOnly) {
            const models: Model[] = [];
            if (tags.length) {
                models.push(
                    ...(await operator.handleTags({
                        tags: tags.map((t) => ({tag: t, id: t})),
                        prepareRecordsOnly: true,
                    })),
                );
            }
            const serverIds = new Set(tags);
            for (const record of await queryAllTags(database).fetch()) {
                if (!serverIds.has(record.id)) {
                    models.push(...(await prepareDeleteTag(record)));
                }
            }
            if (models.length) {
                await operator.batchRecords(models, 'fetchTags');
            }
        }
        return {tags};
    } catch (error) {
        logDebug('error on fetchTags', getFullErrorMessage(error));
        return {error};
    }
};

export const assignTags = async (serverUrl: string, resourceId: string, tags: string[]) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator, database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        await client.assignTags(resourceId, tags);
        const tagRaws = tags.map((tag) => ({tag, id: tag}));
        const resourceTagRaws = tags.map((tag) => ({resource_id: resourceId, tag}));
        await operator.handleTags({tags: tagRaws, prepareRecordsOnly: false});
        await operator.handleResourceTags({resourceTags: resourceTagRaws, prepareRecordsOnly: false});
        await database.write(async () => {
            const record = await database
                .get<ResourceModel>(MM_TABLES.SERVER.RESOURCE)
                .find(resourceId)
                .catch(() => undefined);
            if (record) {
                await record.update((r) => {
                    r.tags = [...new Set([...(r.tags ?? []), ...tags])];
                });
            }
        });
        return {tags};
    } catch (error) {
        logDebug('error on assignTags', getFullErrorMessage(error));
        return {error};
    }
};

export const unassignTags = async (serverUrl: string, resourceId: string, tags: string[]) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        await client.unassignTags(resourceId, tags);
        await database.write(async () => {
            for (const tag of tags) {
                const id = `${resourceId}-${tag}`;
                const record = await database
                    .get('ResourceTag')
                    .find(id)
                    .catch(() => undefined);
                if (record) {
                    await (record as any).destroyPermanently();
                }
            }
            const resource = await database
                .get<ResourceModel>(MM_TABLES.SERVER.RESOURCE)
                .find(resourceId)
                .catch(() => undefined);
            if (resource) {
                await resource.update((r) => {
                    r.tags = (r.tags ?? []).filter((t) => !tags.includes(t));
                });
            }
        });
        return {tags};
    } catch (error) {
        logDebug('error on unassignTags', getFullErrorMessage(error));
        return {error};
    }
};
