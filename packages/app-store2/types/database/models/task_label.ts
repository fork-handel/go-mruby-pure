import type Model from '@nozbe/watermelondb/Model';

export default interface VikunjaTaskLabelModelInterface extends Model {
    taskId: string;
    labelId: string;
    created: string | undefined;
}
