import {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

import {MM_TABLES} from '@/constants/database';
import type VikunjaTaskAssigneeModelInterface from '@/types/database/models/task_assignee';

const {TASK_ASSIGNEE, TASK, USER} = MM_TABLES.SERVER;

/**
 * A TaskAssignee row ('TaskAssignee'), shaped by Vikunja's OpenAPI v2.9.1 `TaskAssignee` schema.
 * Accessors read/write the raw record directly (no legacy-decorator Babel plugin in this package).
 */
export default class VikunjaTaskAssigneeModel extends Model implements VikunjaTaskAssigneeModelInterface {
    static table = TASK_ASSIGNEE;

    static associations: Associations = {
        [TASK]: {type: 'belongs_to', key: 'task_id'},
        [USER]: {type: 'belongs_to', key: 'user_id'},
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
    get userId(): string {
        return this.raw.user_id as string;
    }
    set userId(value: string) {
        this._setRaw('user_id', value as never);
    }
    get created(): string | undefined {
        return this.raw.created as string | undefined;
    }
    set created(value: string | undefined) {
        this._setRaw('created', value as never);
    }
}
