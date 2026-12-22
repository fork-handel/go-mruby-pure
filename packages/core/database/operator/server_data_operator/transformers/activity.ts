import {OperationType} from '@plaatfm/core/constants/database';
import {MM_TABLES} from '@plaatfm/core/constants/database';
import {prepareBaseRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/index';

import type {TransformerArgs} from '@plaatfm/core/database/operator/base_data_operator';
import type ActivityModel from '@plaatfm/core/database/models/server/activity';

export type RawActivity = Record<string, any>;

const {ACTIVITY} = MM_TABLES.SERVER;

export const transformActivityRecord = ({action, database, value}: TransformerArgs<ActivityModel, RawActivity>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (activity: ActivityModel) => {
        activity._raw.id = isCreateAction ? (raw?.id ?? activity.id) : record!.id;
        activity.activityId = raw.id ?? raw.activity_id ?? '';
        activity.times = raw.times;
        activity.template = raw.template;
        activity.rawJson = JSON.stringify(raw);
        activity.lastFetchedAt = Date.now();
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: ACTIVITY,
        value,
        fieldsMapper,
    });
};
