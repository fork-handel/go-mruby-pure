// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MM_TABLES} from '@plaatfm/core/constants/database';
import BaseDataOperator from '@plaatfm/core/database/operator/base_data_operator';
import {getUniqueRawsBy} from '@plaatfm/core/database/operator/utils/general';
import {transformConfigRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/config';
import {transformSystemRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/system';
import {logWarning} from '@plaatfm/core/utils/log';

import type ConfigModel from '@plaatfm/core/database/models/server/config';
import type SystemModel from '@plaatfm/core/database/models/server/system';

export type HandleConfigArgs = {
    configs?: Record<string, any>[];
    configsToDelete?: Record<string, any>[];
    prepareRecordsOnly?: boolean;
};

export type HandleSystemArgs = {
    systems?: Record<string, any>[];
    prepareRecordsOnly?: boolean;
};

const {
    SERVER: {CONFIG, SYSTEM},
} = MM_TABLES;

export default class ServerDataOperatorBase extends BaseDataOperator {
    handleSystem = async ({systems, prepareRecordsOnly = true}: HandleSystemArgs): Promise<SystemModel[]> => {
        if (!systems?.length) {
            logWarning('An empty or undefined "systems" array has been passed to the handleSystem');
            return [];
        }

        return this.handleRecords(
            {
                fieldName: 'id',
                transformer: transformSystemRecord,
                prepareRecordsOnly,
                createOrUpdateRawValues: getUniqueRawsBy({raws: systems, key: 'id'}),
                tableName: SYSTEM,
            },
            'handleSystem',
        ) as Promise<SystemModel[]>;
    };

    handleConfigs = async ({
        configs,
        configsToDelete,
        prepareRecordsOnly = true,
    }: HandleConfigArgs): Promise<ConfigModel[]> => {
        if (!configs?.length && !configsToDelete?.length) {
            logWarning(
                'An empty or undefined "configs" and "configsToDelete" arrays has been passed to the handleConfigs',
            );
            return [];
        }

        return this.handleRecords(
            {
                fieldName: 'id',
                transformer: transformConfigRecord,
                prepareRecordsOnly,
                createOrUpdateRawValues: getUniqueRawsBy({raws: configs || [], key: 'id'}),
                tableName: CONFIG,
                deleteRawValues: configsToDelete || [],
            },
            'handleConfigs',
        ) as Promise<ConfigModel[]>;
    };
}
