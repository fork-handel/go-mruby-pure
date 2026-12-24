import type {Model} from '@nozbe/watermelondb';

export default interface VikunjaTaskAssigneeModelInterface extends Model {
    taskId: string;
    userId: string;
    created: string | undefined;
}
