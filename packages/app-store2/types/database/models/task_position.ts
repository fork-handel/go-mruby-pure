import type {Model} from '@nozbe/watermelondb';

export default interface VikunjaTaskPositionModelInterface extends Model {
    taskId: string;
    projectViewId: string;
    position: number;
}
