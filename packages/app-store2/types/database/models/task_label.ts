import type {Model} from '@nozbe/watermelondb';

export default interface VikunjaTaskLabelModelInterface extends Model {
    taskId: string;
    labelId: string;
    created: string | undefined;
}
