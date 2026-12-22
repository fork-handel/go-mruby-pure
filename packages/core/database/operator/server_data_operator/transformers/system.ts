import {OperationType} from '@plaatfm/core/constants/database';
import {MM_TABLES} from '@plaatfm/core/constants/database';
import {prepareBaseRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/index';

import type {TransformerArgs} from '@plaatfm/core/database/operator/base_data_operator';
import type SystemModel from '@plaatfm/core/database/models/server/system';

export type RawSystem = Record<string, any>;

const {SYSTEM} = MM_TABLES.SERVER;

export const transformSystemRecord = ({action, database, value}: TransformerArgs<SystemModel, RawSystem>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (system: SystemModel) => {
        system._raw.id = isCreateAction ? (raw?.id ?? system.id) : record!.id;
        system.value = raw.value;
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: SYSTEM,
        value,
        fieldsMapper,
    });
};
