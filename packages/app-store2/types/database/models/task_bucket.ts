import type {Model} from '@nozbe/watermelondb';

export default interface VikunjaTaskBucketModelInterface extends Model {
    taskId: string;
    bucketId: string;
    projectViewId: string;
}
