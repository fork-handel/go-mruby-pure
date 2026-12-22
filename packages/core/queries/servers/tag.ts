// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Database, Q} from '@nozbe/watermelondb';
import {distinctUntilChanged, map} from 'rxjs/operators';

import {MM_TABLES} from '@plaatfm/core/constants/database';

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import type ResourceTagModel from '@plaatfm/core/database/models/server/resource_tag';
import type TagModel from '@plaatfm/core/database/models/server/tag';
import type {Model} from '@nozbe/watermelondb';

const {
    SERVER: {TAG, RESOURCE_TAG},
} = MM_TABLES;

export const getTagById = async (database: Database, tagId: string) => {
    try {
        return await database.get<TagModel>(TAG).find(tagId);
    } catch {
        return undefined;
    }
};

export const prepareDeleteTag = async (tag: TagModel): Promise<Model[]> => {
    try {
        const preparedModels: Model[] = [tag.prepareDestroyPermanently()];

        const resourceTags = await tag.resourceTags.fetch().catch(() => []);
        for (const resourceTag of resourceTags) {
            preparedModels.push(resourceTag.prepareDestroyPermanently());
        }

        return preparedModels;
    } catch {
        return [];
    }
};

export const queryAllTags = (database: Database) => {
    return database.get<TagModel>(TAG).query(Q.sortBy('tag', Q.asc));
};

export const observeAllTags = (database: Database) => {
    // `tag` is the only rendered column (see GROUP_LIST_COLUMNS in group.ts).
    return queryAllTags(database).observeWithColumns(['tag']);
};

const sameStringArray = (a: string[], b: string[]) => {
    return a.length === b.length && a.every((value, index) => value === b[index]);
};

export const observeTagNames = (database: Database) => {
    return observeAllTags(database).pipe(
        map((tags) => tags.map((t) => t.tag).filter(Boolean)),
        distinctUntilChanged(sameStringArray),
    );
};

export const queryResourceTagsForResource = (database: Database, resourceId: string) => {
    return database.get<ResourceTagModel>(RESOURCE_TAG).query(Q.where('resource_id', resourceId));
};

export const queryResourceTagsForTag = (database: Database, tag: string) => {
    return database.get<ResourceTagModel>(RESOURCE_TAG).query(Q.where('tag', tag));
};

export async function prepareTags(operator: ServerDataOperator, tags: Record<string, any>[]): Promise<TagModel[]> {
    return operator.handleTags({tags, prepareRecordsOnly: true});
}

export async function prepareResourceTags(
    operator: ServerDataOperator,
    resourceTags: Record<string, any>[],
): Promise<ResourceTagModel[]> {
    return operator.handleResourceTags({resourceTags, prepareRecordsOnly: true});
}
