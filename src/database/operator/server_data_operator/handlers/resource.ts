// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MM_TABLES} from '@/constants/database';
import {transformResourceRecord} from '@/database/operator/server_data_operator/transformers/resource';
import {getUniqueRawsBy} from '@/database/operator/utils/general';
import {logWarning} from '@/utils/log';

import type ServerDataOperatorBase from '@/database/operator/server_data_operator/handlers';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import type ResourceModel from '@/database/models/server/resource';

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
