// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MM_TABLES} from '@plaatfm/core/constants/database';
import {buildResourceTagKey} from '@plaatfm/core/database/operator/server_data_operator/comparators';
import {transformResourceTagRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/resource_tag';
import {transformTagRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/tag';
import {getUniqueRawsBy} from '@plaatfm/core/database/operator/utils/general';
import {logWarning} from '@plaatfm/core/utils/log';

import type ServerDataOperatorBase from '@plaatfm/core/database/operator/server_data_operator/handlers';
import type {Constructor} from '@plaatfm/core/database/operator/server_data_operator/types';
import type ResourceTagModel from '@plaatfm/core/database/models/server/resource_tag';
import type TagModel from '@plaatfm/core/database/models/server/tag';

export interface TagHandlerMix {
    handleTags: ({tags, prepareRecordsOnly}: HandleTagsArgs) => Promise<TagModel[]>;
    handleResourceTags: ({resourceTags, prepareRecordsOnly}: HandleResourceTagsArgs) => Promise<ResourceTagModel[]>;
}

export type HandleResourceTagsArgs = {
    resourceTags?: Record<string, any>[];
    prepareRecordsOnly?: boolean;
};

export type HandleTagsArgs = {
    tags?: Record<string, any>[];
    prepareRecordsOnly?: boolean;
};

const {TAG, RESOURCE_TAG} = MM_TABLES.SERVER;

const TagHandler = <TBase extends Constructor<ServerDataOperatorBase>>(superclass: TBase) =>
    class extends superclass {
        handleTags = async ({tags, prepareRecordsOnly = true}: HandleTagsArgs): Promise<TagModel[]> => {
            if (!tags?.length) {
                logWarning('An empty or undefined "tags" array has been passed to the handleTags method');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: tags.map((t) => ({...t, id: t.id ?? t.tag ?? t.value})),
                key: 'id',
            });

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformTagRecord,
                    createOrUpdateRawValues,
                    tableName: TAG,
                    prepareRecordsOnly,
                },
                'handleTags',
            ) as Promise<TagModel[]>;
        };

        handleResourceTags = async ({
            resourceTags,
            prepareRecordsOnly = true,
        }: HandleResourceTagsArgs): Promise<ResourceTagModel[]> => {
            if (!resourceTags?.length) {
                logWarning(
                    'An empty or undefined "resourceTags" array has been passed to the handleResourceTags method',
                );
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: resourceTags.map((r) => {
                    const resourceId = r.resource_id ?? r.resourceId ?? '';
                    const tag = r.tag ?? '';
                    return {
                        ...r,
                        id: r.id ?? buildResourceTagKey({resource_id: resourceId, tag}),
                        resource_id: resourceId,
                        tag,
                    };
                }),
                key: 'id',
            });

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformResourceTagRecord,
                    createOrUpdateRawValues,
                    tableName: RESOURCE_TAG,
                    prepareRecordsOnly,
                },
                'handleResourceTags',
            ) as Promise<ResourceTagModel[]>;
        };
    };

export default TagHandler;
