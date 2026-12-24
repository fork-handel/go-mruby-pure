import {MM_TABLES} from '@/constants/database';
import type VikunjaBucketModel from '@/database/models/bucket';
import type BaseDataOperator from '@/database/operator/base_data_operator';
import {type RawBucket, transformBucketRecord} from '@/database/operator/server_data_operator/transformers/bucket';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import {getUniqueRawsBy} from '@/database/operator/utils/general';

export interface BucketHandlerMix {
    handleBuckets: ({buckets, prepareRecordsOnly}: HandleBucketsArgs) => Promise<VikunjaBucketModel[]>;
}

export type HandleBucketsArgs = {
    buckets?: RawBucket[];
    prepareRecordsOnly?: boolean;
};

const {BUCKET} = MM_TABLES.SERVER;

const BucketHandler = <TBase extends Constructor<BaseDataOperator>>(superclass: TBase) =>
    class extends superclass {
        handleBuckets = async ({
            buckets,
            prepareRecordsOnly = true,
        }: HandleBucketsArgs): Promise<VikunjaBucketModel[]> => {
            if (!buckets?.length) {
                console.warn('An empty or undefined "buckets" array has been passed to handleBuckets');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: buckets.map((item) => ({
                    ...item,
                    remote_id: item.id,
                    id: String(item.id),
                })),
                key: 'id',
            }) as unknown as RawBucket[];

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformBucketRecord,
                    createOrUpdateRawValues,
                    tableName: BUCKET,
                    prepareRecordsOnly,
                },
                'handleBuckets',
            ) as Promise<VikunjaBucketModel[]>;
        };
    };

export default BucketHandler;
