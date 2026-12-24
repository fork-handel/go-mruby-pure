import type Model from '@nozbe/watermelondb/Model';

export default interface VikunjaTaskPositionModelInterface extends Model {
    taskId: string;
    projectViewId: string;
    position: number;
}
