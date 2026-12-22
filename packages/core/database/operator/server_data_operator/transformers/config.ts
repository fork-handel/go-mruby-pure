import {OperationType} from '@plaatfm/core/constants/database';
import {MM_TABLES} from '@plaatfm/core/constants/database';
import {prepareBaseRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/index';

import type {TransformerArgs} from '@plaatfm/core/database/operator/base_data_operator';
import type ConfigModel from '@plaatfm/core/database/models/server/config';

export type RawConfig = Record<string, any>;

const {CONFIG} = MM_TABLES.SERVER;

export const transformConfigRecord = ({action, database, value}: TransformerArgs<ConfigModel, RawConfig>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (config: ConfigModel) => {
        config._raw.id = isCreateAction ? (raw?.id ?? config.id) : record!.id;
        config.value = raw.value;
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: CONFIG,
        value,
        fieldsMapper,
    });
};
