import {OperationType} from '@plaatfm/core/constants/database';
import {MM_TABLES} from '@plaatfm/core/constants/database';
import {prepareBaseRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/index';

import type {TransformerArgs} from '@plaatfm/core/database/operator/base_data_operator';
import type TagModel from '@plaatfm/core/database/models/server/tag';

export type RawTag = Record<string, any>;

const {TAG} = MM_TABLES.SERVER;

export const transformTagRecord = ({action, database, value}: TransformerArgs<TagModel, RawTag>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (tag: TagModel) => {
        const tagValue = raw.tag ?? raw.value ?? raw.id ?? '';
        tag._raw.id = isCreateAction ? (raw?.id ?? tagValue) : record!.id;
        tag.tag = tagValue;
        tag.rawJson = raw.raw_json ?? JSON.stringify(raw);
        tag.lastFetchedAt = Date.now();
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: TAG,
        value,
        fieldsMapper,
    });
};
