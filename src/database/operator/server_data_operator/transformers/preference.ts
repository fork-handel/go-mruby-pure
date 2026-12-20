import {OperationType} from '@/constants/database';
import {MM_TABLES} from '@/constants/database';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers/index';

import type {TransformerArgs} from '@/database/operator/base_data_operator';
import type PreferenceModel from '@/database/models/server/preference';

const {PREFERENCE} = MM_TABLES.SERVER;

/**
 * Prepares a Preference record for a create or update action. The record id
 * is the category-name key built by `buildPreferenceKey`, so one row exists
 * per preference instead of one per server response.
 */
export const transformPreferenceRecord = ({
    action,
    database,
    value,
}: TransformerArgs<PreferenceModel, PreferenceType>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;

    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (preference: PreferenceModel) => {
        preference._raw.id = isCreateAction ? `${raw.category}-${raw.name}` : record!.id;
        preference.category = raw.category;
        preference.name = raw.name;
        preference.userId = raw.user_id;
        preference.value = raw.value;
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: PREFERENCE,
        value,
        fieldsMapper,
    });
};
