// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MM_TABLES} from '@plaatfm/core/constants/database';
import {transformResourceRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/resource';
import {getUniqueRawsBy} from '@plaatfm/core/database/operator/utils/general';
import {logWarning} from '@plaatfm/core/utils/log';

import type ServerDataOperatorBase from '@plaatfm/core/database/operator/server_data_operator/handlers';
import type {Constructor} from '@plaatfm/core/database/operator/server_data_operator/types';
import type ResourceModel from '@plaatfm/core/database/models/server/resource';

export interface ResourceHandlerMix {
    handleResources: ({resources, prepareRecordsOnly}: HandleResourcesArgs) => Promise<ResourceModel[]>;
}

export type HandleResourcesArgs = {
    resources?: Record<string, any>[];
    prepareRecordsOnly?: boolean;
};

const {RESOURCE} = MM_TABLES.SERVER;

const ResourceHandler = <TBase extends Constructor<ServerDataOperatorBase>>(superclass: TBase) =>
    class extends superclass {
        handleResources = async ({
            resources,
            prepareRecordsOnly = true,
        }: HandleResourcesArgs): Promise<ResourceModel[]> => {
            if (!resources?.length) {
                logWarning('An empty or undefined "resources" array has been passed to the handleResources method');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({raws: resources, key: 'id'}).map((r) => ({
                ...r,
                id: r.id ?? r.remote_id,
            }));

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformResourceRecord,
                    createOrUpdateRawValues,
                    tableName: RESOURCE,
                    prepareRecordsOnly,
                },
                'handleResources',
            ) as Promise<ResourceModel[]>;
        };
    };

export default ResourceHandler;
