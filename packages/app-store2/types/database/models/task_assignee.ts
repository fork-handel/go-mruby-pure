import type Model from '@nozbe/watermelondb/Model';

export default interface VikunjaTaskAssigneeModelInterface extends Model {
    taskId: string;
    userId: string;
    created: string | undefined;
}
