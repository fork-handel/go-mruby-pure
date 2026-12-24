import {MM_TABLES} from '@/constants/database';
import type VikunjaTaskBucketModel from '@/database/models/task_bucket';
import type BaseDataOperator from '@/database/operator/base_data_operator';
import {
    buildTaskBucketId,
    type RawTaskBucket,
    transformTaskBucketRecord,
} from '@/database/operator/server_data_operator/transformers/task_bucket';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import {getUniqueRawsBy} from '@/database/operator/utils/general';

export interface TaskBucketHandlerMix {
    handleTaskBuckets: ({items, prepareRecordsOnly}: HandleTaskBucketsArgs) => Promise<VikunjaTaskBucketModel[]>;
}

export type HandleTaskBucketsArgs = {
    items?: RawTaskBucket[];
    prepareRecordsOnly?: boolean;
};

const {TASK_BUCKET} = MM_TABLES.SERVER;

const TaskBucketHandler = <TBase extends Constructor<BaseDataOperator>>(superclass: TBase) =>
    class extends superclass {
        handleTaskBuckets = async ({
            items,
            prepareRecordsOnly = true,
        }: HandleTaskBucketsArgs): Promise<VikunjaTaskBucketModel[]> => {
            if (!items?.length) {
                console.warn('An empty or undefined "items" array has been passed to handleTaskBuckets');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: items.map((item) => ({
                    ...item,
                    id: buildTaskBucketId(String(item.task_id), String(item.bucket_id), String(item.project_view_id)),
                })),
                key: 'id',
            }) as unknown as RawTaskBucket[];

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformTaskBucketRecord,
                    createOrUpdateRawValues,
                    tableName: TASK_BUCKET,
                    prepareRecordsOnly,
                },
                'handleTaskBuckets',
            ) as Promise<VikunjaTaskBucketModel[]>;
        };
    };

export default TaskBucketHandler;
