import {OperationType} from '@plaatfm/core/constants/database';

import type {TransformerArgs} from '@plaatfm/core/database/operator/base_data_operator';
import type Model from '@nozbe/watermelondb/Model';

type PrepareBaseRecordArgs<T extends Model, R extends Record<string, any>> = TransformerArgs<T, R> & {
    fieldsMapper: (record: T) => void;
};

export const prepareBaseRecord = async <T extends Model, R extends Record<string, any>>({
    action,
    database,
    tableName,
    value,
    fieldsMapper,
}: PrepareBaseRecordArgs<T, R>) => {
    if (action === OperationType.UPDATE) {
        const record = value.record!;
        return record.prepareUpdate(() => fieldsMapper(record));
    }

    return database.collections.get<T>(tableName!).prepareCreate((record) => fieldsMapper(record));
};
