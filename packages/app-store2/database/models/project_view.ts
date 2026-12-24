import {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

import type {ProjectViewBucketConfiguration, TaskCollection} from '@/client/tasks/types';
import {MM_TABLES} from '@/constants/database';
import type VikunjaProjectViewModelInterface from '@/types/database/models/project_view';

const {PROJECT_VIEW, BUCKET, PROJECT, TASK_POSITION} = MM_TABLES.SERVER;

/**
 * A ProjectView row ('ProjectView'), shaped by Vikunja's OpenAPI v2.9.1 `ProjectView` schema.
 * Accessors read/write the raw record directly (no legacy-decorator Babel plugin in this package).
 */
export default class VikunjaProjectViewModel extends Model implements VikunjaProjectViewModelInterface {
    static table = PROJECT_VIEW;

    static associations: Associations = {
        [PROJECT]: {type: 'belongs_to', key: 'project_id'},
        [BUCKET]: {type: 'has_many', foreignKey: 'project_view_id'},
        [TASK_POSITION]: {type: 'has_many', foreignKey: 'project_view_id'},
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
    get projectId(): number {
        return this.raw.project_id as number;
    }
    set projectId(value: number) {
        this._setRaw('project_id', value as never);
    }
    get title(): string {
        return this.raw.title as string;
    }
    set title(value: string) {
        this._setRaw('title', value as never);
    }
    get viewKind(): 'list' | 'gantt' | 'table' | 'kanban' | undefined {
        return this.raw.view_kind as 'list' | 'gantt' | 'table' | 'kanban' | undefined;
    }
    set viewKind(value: 'list' | 'gantt' | 'table' | 'kanban' | undefined) {
        this._setRaw('view_kind', value as never);
    }
    get position(): number | undefined {
        return this.raw.position as number | undefined;
    }
    set position(value: number | undefined) {
        this._setRaw('position', value as never);
    }
    get bucketConfigurationMode(): 'none' | 'manual' | 'filter' | undefined {
        return this.raw.bucket_configuration_mode as 'none' | 'manual' | 'filter' | undefined;
    }
    set bucketConfigurationMode(value: 'none' | 'manual' | 'filter' | undefined) {
        this._setRaw('bucket_configuration_mode', value as never);
    }
    get defaultBucketId(): number | undefined {
        return this.raw.default_bucket_id as number | undefined;
    }
    set defaultBucketId(value: number | undefined) {
        this._setRaw('default_bucket_id', value as never);
    }
    get doneBucketId(): number | undefined {
        return this.raw.done_bucket_id as number | undefined;
    }
    set doneBucketId(value: number | undefined) {
        this._setRaw('done_bucket_id', value as never);
    }
    get filter(): TaskCollection | null {
        try {
            const v = this.raw.filter;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as TaskCollection | null);
        } catch {
            return null;
        }
    }
    set filter(value: TaskCollection | null) {
        this._setRaw('filter', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get bucketConfiguration(): ProjectViewBucketConfiguration[] | null {
        try {
            const v = this.raw.bucket_configuration;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as ProjectViewBucketConfiguration[] | null);
        } catch {
            return null;
        }
    }
    set bucketConfiguration(value: ProjectViewBucketConfiguration[] | null) {
        this._setRaw(
            'bucket_configuration',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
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
