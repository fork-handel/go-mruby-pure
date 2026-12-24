import {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

import {MM_TABLES} from '@/constants/database';
import type VikunjaTaskBucketModelInterface from '@/types/database/models/task_bucket';

const {TASK_BUCKET, BUCKET, TASK} = MM_TABLES.SERVER;

/**
 * A TaskBucket row ('TaskBucket'), shaped by Vikunja's OpenAPI v2.9.1 `TaskBucket` schema.
 * Accessors read/write the raw record directly (no legacy-decorator Babel plugin in this package).
 */
export default class VikunjaTaskBucketModel extends Model implements VikunjaTaskBucketModelInterface {
    static table = TASK_BUCKET;

    static associations: Associations = {
        [TASK]: {type: 'belongs_to', key: 'task_id'},
        [BUCKET]: {type: 'belongs_to', key: 'bucket_id'},
    };

    private get raw() {
        return this._raw as unknown as Record<string, unknown>;
    }

    get taskId(): string {
        return this.raw.task_id as string;
    }
    set taskId(value: string) {
        this._setRaw('task_id', value as never);
    }
    get bucketId(): string {
        return this.raw.bucket_id as string;
    }
    set bucketId(value: string) {
        this._setRaw('bucket_id', value as never);
    }
    get projectViewId(): string {
        return this.raw.project_view_id as string;
    }
    set projectViewId(value: string) {
        this._setRaw('project_view_id', value as never);
    }
}
