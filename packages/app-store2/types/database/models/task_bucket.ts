import type Model from '@nozbe/watermelondb/Model';

export default interface VikunjaTaskBucketModelInterface extends Model {
    taskId: string;
    bucketId: string;
    projectViewId: string;
}
