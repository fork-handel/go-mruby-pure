import {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

import {MM_TABLES} from '@/constants/database';
import type VikunjaBucketModelInterface from '@/types/database/models/bucket';

const {BUCKET, PROJECT_VIEW, TASK_BUCKET} = MM_TABLES.SERVER;

/**
 * A Bucket row ('Bucket'), shaped by Vikunja's OpenAPI v2.9.1 `Bucket` schema.
 * Accessors read/write the raw record directly (no legacy-decorator Babel plugin in this package).
 */
export default class VikunjaBucketModel extends Model implements VikunjaBucketModelInterface {
    static table = BUCKET;

    static associations: Associations = {
        [PROJECT_VIEW]: {type: 'belongs_to', key: 'project_view_id'},
        [TASK_BUCKET]: {type: 'has_many', foreignKey: 'bucket_id'},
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
    get projectViewId(): number {
        return this.raw.project_view_id as number;
    }
    set projectViewId(value: number) {
        this._setRaw('project_view_id', value as never);
    }
    get title(): string {
        return this.raw.title as string;
    }
    set title(value: string) {
        this._setRaw('title', value as never);
    }
    get position(): number | undefined {
        return this.raw.position as number | undefined;
    }
    set position(value: number | undefined) {
        this._setRaw('position', value as never);
    }
    get limitCount(): number | undefined {
        return this.raw.limit_count as number | undefined;
    }
    set limitCount(value: number | undefined) {
        this._setRaw('limit_count', value as never);
    }
    get count(): number | undefined {
        return this.raw.count as number | undefined;
    }
    set count(value: number | undefined) {
        this._setRaw('count', value as never);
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
