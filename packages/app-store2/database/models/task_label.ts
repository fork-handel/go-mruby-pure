import {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

import {MM_TABLES} from '@/constants/database';
import type VikunjaTaskLabelModelInterface from '@/types/database/models/task_label';

const {TASK_LABEL, LABEL, TASK} = MM_TABLES.SERVER;

/**
 * A TaskLabel row ('TaskLabel'), shaped by Vikunja's OpenAPI v2.9.1 `TaskLabel` schema.
 * Accessors read/write the raw record directly (no legacy-decorator Babel plugin in this package).
 */
export default class VikunjaTaskLabelModel extends Model implements VikunjaTaskLabelModelInterface {
    static table = TASK_LABEL;

    static associations: Associations = {
        [TASK]: {type: 'belongs_to', key: 'task_id'},
        [LABEL]: {type: 'belongs_to', key: 'label_id'},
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
    get labelId(): string {
        return this.raw.label_id as string;
    }
    set labelId(value: string) {
        this._setRaw('label_id', value as never);
    }
    get created(): string | undefined {
        return this.raw.created as string | undefined;
    }
    set created(value: string | undefined) {
        this._setRaw('created', value as never);
    }
}
