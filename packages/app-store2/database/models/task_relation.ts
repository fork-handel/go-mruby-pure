import {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

import type {TaskRelation} from '@/client/tasks/types';
import {MM_TABLES} from '@/constants/database';
import type VikunjaTaskRelationModelInterface from '@/types/database/models/task_relation';

const {TASK_RELATION, TASK} = MM_TABLES.SERVER;

/**
 * A TaskRelation row ('TaskRelation'), shaped by Vikunja's OpenAPI v2.9.1 `TaskRelation` schema.
 * Accessors read/write the raw record directly (no legacy-decorator Babel plugin in this package).
 */
export default class VikunjaTaskRelationModel extends Model implements VikunjaTaskRelationModelInterface {
    static table = TASK_RELATION;

    static associations: Associations = {
        [TASK]: {type: 'belongs_to', key: 'task_id'},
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
    get otherTaskId(): string {
        return this.raw.other_task_id as string;
    }
    set otherTaskId(value: string) {
        this._setRaw('other_task_id', value as never);
    }
    get relationKind(): TaskRelation['relation_kind'] {
        return this.raw.relation_kind as TaskRelation['relation_kind'];
    }
    set relationKind(value: TaskRelation['relation_kind']) {
        this._setRaw('relation_kind', value as never);
    }
    get created(): string | undefined {
        return this.raw.created as string | undefined;
    }
    set created(value: string | undefined) {
        this._setRaw('created', value as never);
    }
    get createdById(): number | undefined {
        return this.raw.created_by_id as number | undefined;
    }
    set createdById(value: number | undefined) {
        this._setRaw('created_by_id', value as never);
    }
}
