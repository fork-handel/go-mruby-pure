import type Model from '@nozbe/watermelondb/Model';
import type {TaskRelation} from '@/client/tasks/types';

export default interface VikunjaTaskRelationModelInterface extends Model {
    taskId: string;
    otherTaskId: string;
    relationKind: TaskRelation['relation_kind'];
    created: string | undefined;
    createdById: number | undefined;
}
