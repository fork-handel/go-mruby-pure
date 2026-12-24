import {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

import {MM_TABLES} from '@/constants/database';
import type VikunjaLabelModelInterface from '@/types/database/models/label';

const {LABEL, TASK_LABEL} = MM_TABLES.SERVER;

/**
 * A Label row ('Label'), shaped by Vikunja's OpenAPI v2.9.1 `Label` schema.
 * Accessors read/write the raw record directly (no legacy-decorator Babel plugin in this package).
 */
export default class VikunjaLabelModel extends Model implements VikunjaLabelModelInterface {
    static table = LABEL;

    static associations: Associations = {
        [TASK_LABEL]: {type: 'has_many', foreignKey: 'label_id'},
    };

    private get raw() {
        return this._raw as unknown as Record<string, unknown>;
    }

    get remoteId(): number {
        return this.raw.remote_id as number;
    }
    set remoteId(value: number) {
        this._setRaw('remote_id', value as never);
    }
    get title(): string {
        return this.raw.title as string;
    }
    set title(value: string) {
        this._setRaw('title', value as never);
    }
    get description(): string | undefined {
        return this.raw.description as string | undefined;
    }
    set description(value: string | undefined) {
        this._setRaw('description', value as never);
    }
    get hexColor(): string | undefined {
        return this.raw.hex_color as string | undefined;
    }
    set hexColor(value: string | undefined) {
        this._setRaw('hex_color', value as never);
    }
    get createdById(): number | undefined {
        return this.raw.created_by_id as number | undefined;
    }
    set createdById(value: number | undefined) {
        this._setRaw('created_by_id', value as never);
    }
    get created(): string | undefined {
        return this.raw.created as string | undefined;
    }
    set created(value: string | undefined) {
        this._setRaw('created', value as never);
    }
    get updated(): string | undefined {
        return this.raw.updated as string | undefined;
    }
    set updated(value: string | undefined) {
        this._setRaw('updated', value as never);
    }
    get rawJson(): string {
        return this.raw.raw_json as string;
    }
    set rawJson(value: string) {
        this._setRaw('raw_json', value as never);
    }
    get lastFetchedAt(): number {
        return this.raw.last_fetched_at as number;
    }
    set lastFetchedAt(value: number) {
        this._setRaw('last_fetched_at', value as never);
    }
}
