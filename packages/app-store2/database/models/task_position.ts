import {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

import {MM_TABLES} from '@/constants/database';
import type VikunjaTaskPositionModelInterface from '@/types/database/models/task_position';

const {TASK_POSITION, PROJECT_VIEW, TASK} = MM_TABLES.SERVER;

/**
 * A TaskPosition row ('TaskPosition'), shaped by Vikunja's OpenAPI v2.9.1 `TaskPosition` schema.
 * Accessors read/write the raw record directly (no legacy-decorator Babel plugin in this package).
 */
export default class VikunjaTaskPositionModel extends Model implements VikunjaTaskPositionModelInterface {
    static table = TASK_POSITION;

    static associations: Associations = {
        [TASK]: {type: 'belongs_to', key: 'task_id'},
        [PROJECT_VIEW]: {type: 'belongs_to', key: 'project_view_id'},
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
    get projectViewId(): string {
        return this.raw.project_view_id as string;
    }
    set projectViewId(value: string) {
        this._setRaw('project_view_id', value as never);
    }
    get position(): number {
        return this.raw.position as number;
    }
    set position(value: number) {
        this._setRaw('position', value as never);
    }
}
