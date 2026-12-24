import {MM_TABLES, OperationType} from '@/constants/database';
import type VikunjaTaskBucketModel from '@/database/models/task_bucket';
import type {TransformerArgs} from '@/database/operator/base_data_operator';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers';

export type RawTaskBucket = {
    task_id: string;
    bucket_id: string;
    project_view_id: string;
};

const {TASK_BUCKET} = MM_TABLES.SERVER;

export const buildTaskBucketId = (taskId: string, bucketId: string, projectViewId: string) =>
    `${taskId}-${bucketId}-${projectViewId}`;

export const transformTaskBucketRecord = ({
    action,
    database,
    value,
}: TransformerArgs<VikunjaTaskBucketModel, RawTaskBucket>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (record: VikunjaTaskBucketModel) => {
        record._raw.id = isCreateAction
            ? buildTaskBucketId(String(raw.task_id), String(raw.bucket_id), String(raw.project_view_id))
            : record!.id;
        record.taskId = raw.task_id;
        record.bucketId = raw.bucket_id;
        record.projectViewId = raw.project_view_id;
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: TASK_BUCKET,
        value,
        fieldsMapper,
    });
};
