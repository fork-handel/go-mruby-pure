// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MM_TABLES, OperationType} from '@plaatfm/core/constants/database';
import {prepareBaseRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers';

import type GlobalModel from '@plaatfm/core/database/models/app/global';
import type InfoModel from '@plaatfm/core/database/models/app/info';
import type {AppInfo, IdValue} from '@plaatfm/core/database/operator/app_data_operator/types';
import type {TransformerArgs} from '@plaatfm/core/database/operator/base_data_operator';

const {INFO, GLOBAL} = MM_TABLES.APP;

/**
 * transformInfoRecord: Prepares a record of the APP database 'Info' table for update or create actions.
 * @param {TransformerArgs} operator
 * @param {Database} operator.database
 * @param {RecordPair} operator.value
 * @returns {Promise<Model>}
 */
export const transformInfoRecord = ({
    action,
    database,
    value,
}: TransformerArgs<InfoModel, AppInfo>): Promise<InfoModel> => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;

    const fieldsMapper = (app: InfoModel) => {
        app._raw.id = isCreateAction ? app.id : (record?.id ?? app.id);
        app.buildNumber = raw?.build_number;
        app.createdAt = raw?.created_at;
        app.versionNumber = raw?.version_number;
    };

    return prepareBaseRecord({
        action,
        database,
        fieldsMapper,
        tableName: INFO,
        value,
    });
};

/**
 * transformGlobalRecord: Prepares a record of the APP database 'Global' table for update or create actions.
 * @param {TransformerArgs} operator
 * @param {Database} operator.database
 * @param {RecordPair} operator.value
 * @returns {Promise<Model>}
 */
export const transformGlobalRecord = ({
    action,
    database,
    value,
}: TransformerArgs<GlobalModel, IdValue>): Promise<GlobalModel> => {
    const raw = value.raw;

    const fieldsMapper = (global: GlobalModel) => {
        global._raw.id = raw?.id;
        global.value = raw?.value;
    };

    return prepareBaseRecord({
        action,
        database,
        fieldsMapper,
        tableName: GLOBAL,
        value,
    });
};
