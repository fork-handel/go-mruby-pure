import {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

import type {Project, Subscription} from '@/client/tasks/types';
import {MM_TABLES} from '@/constants/database';
import type VikunjaProjectModelInterface from '@/types/database/models/project';

const {PROJECT, PROJECT_VIEW, TASK} = MM_TABLES.SERVER;

/**
 * A Project row ('Project'), shaped by Vikunja's OpenAPI v2.9.1 `Project` schema.
 * Accessors read/write the raw record directly (no legacy-decorator Babel plugin in this package).
 */
export default class VikunjaProjectModel extends Model implements VikunjaProjectModelInterface {
    static table = PROJECT;

    static associations: Associations = {
        [TASK]: {type: 'has_many', foreignKey: 'project_id'},
        [PROJECT_VIEW]: {type: 'has_many', foreignKey: 'project_id'},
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
    get identifier(): string | undefined {
        return this.raw.identifier as string | undefined;
    }
    set identifier(value: string | undefined) {
        this._setRaw('identifier', value as never);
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
    get backgroundBlurHash(): string | undefined {
        return this.raw.background_blur_hash as string | undefined;
    }
    set backgroundBlurHash(value: string | undefined) {
        this._setRaw('background_blur_hash', value as never);
    }
    get backgroundInformation(): unknown {
        try {
            const v = this.raw.background_information;
            return v === undefined || v === null || v === '' ? null : (JSON.parse(v as string) as unknown);
        } catch {
            return null;
        }
    }
    set backgroundInformation(value: unknown) {
        this._setRaw(
            'background_information',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get isArchived(): boolean | undefined {
        return this.raw.is_archived as boolean | undefined;
    }
    set isArchived(value: boolean | undefined) {
        this._setRaw('is_archived', value as never);
    }
    get isFavorite(): boolean | undefined {
        return this.raw.is_favorite as boolean | undefined;
    }
    set isFavorite(value: boolean | undefined) {
        this._setRaw('is_favorite', value as never);
    }
    get isShared(): boolean | undefined {
        return this.raw.is_shared as boolean | undefined;
    }
    set isShared(value: boolean | undefined) {
        this._setRaw('is_shared', value as never);
    }
    get maxPermission(): number | undefined {
        return this.raw.max_permission as number | undefined;
    }
    set maxPermission(value: number | undefined) {
        this._setRaw('max_permission', value as never);
    }
    get ownerId(): number | undefined {
        return this.raw.owner_id as number | undefined;
    }
    set ownerId(value: number | undefined) {
        this._setRaw('owner_id', value as never);
    }
    get parentProjectId(): number | undefined {
        return this.raw.parent_project_id as number | undefined;
    }
    set parentProjectId(value: number | undefined) {
        this._setRaw('parent_project_id', value as never);
    }
    get position(): number | undefined {
        return this.raw.position as number | undefined;
    }
    set position(value: number | undefined) {
        this._setRaw('position', value as never);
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
    get deletedAt(): string | undefined {
        return this.raw.deleted_at as string | undefined;
    }
    set deletedAt(value: string | undefined) {
        this._setRaw('deleted_at', value as never);
    }
    get deletedById(): number | undefined {
        return this.raw.deleted_by_id as number | undefined;
    }
    set deletedById(value: number | undefined) {
        this._setRaw('deleted_by_id', value as never);
    }
    get subscription(): Subscription | null {
        try {
            const v = this.raw.subscription;
            return v === undefined || v === null || v === '' ? null : (JSON.parse(v as string) as Subscription | null);
        } catch {
            return null;
        }
    }
    set subscription(value: Subscription | null) {
        this._setRaw(
            'subscription',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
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

    toProject(): Project {
        return {
            id: this.remoteId,
            title: this.title,
            identifier: this.identifier,
            description: this.description,
            hex_color: this.hexColor,
            background_blur_hash: this.backgroundBlurHash,
            background_information: this.backgroundInformation,
            is_archived: this.isArchived,
            is_favorite: this.isFavorite,
            is_shared: this.isShared,
            max_permission: this.maxPermission,
            parent_project_id: this.parentProjectId,
            position: this.position,
            created: this.created,
            updated: this.updated,
            deleted_at: this.deletedAt,
            subscription: this.subscription ?? undefined,
        };
    }
}
