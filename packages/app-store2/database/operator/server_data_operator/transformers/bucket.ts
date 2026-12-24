import type {Bucket} from '@/client/tasks/types';
import {MM_TABLES, OperationType} from '@/constants/database';
import type VikunjaBucketModel from '@/database/models/bucket';
import type {TransformerArgs} from '@/database/operator/base_data_operator';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers';

export type RawBucket = Bucket & {remote_id?: number};

const {BUCKET} = MM_TABLES.SERVER;

export const transformBucketRecord = ({action, database, value}: TransformerArgs<VikunjaBucketModel, RawBucket>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (record: VikunjaBucketModel) => {
        record._raw.id = isCreateAction ? String(raw.id) : record!.id;
        record.remoteId = raw.remote_id ?? raw.id!;
        record.projectViewId = raw.project_view_id!;
        record.title = raw.title ?? '';
        record.position = raw.position;
        record.limitCount = raw.limit;
        record.count = raw.count;
        record.createdById = raw.created_by?.id;
        record.created = raw.created;
        record.updated = raw.updated;
        record.rawJson = JSON.stringify(raw);
        record.lastFetchedAt = Date.now();
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: BUCKET,
        value,
        fieldsMapper,
    });
};
