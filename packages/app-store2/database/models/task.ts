import {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

import type {
    Bucket,
    Label,
    Subscription,
    Task,
    TaskAttachment,
    TaskComment,
    TaskPosition,
    TaskReminder,
    User,
} from '@/client/tasks/types';
import {MM_TABLES} from '@/constants/database';
import type VikunjaTaskModelInterface from '@/types/database/models/task';

const {TASK, PROJECT, TASK_ASSIGNEE, TASK_BUCKET, TASK_LABEL, TASK_POSITION, TASK_RELATION} = MM_TABLES.SERVER;

/**
 * A Task row ('Task'), shaped by Vikunja's OpenAPI v2.9.1 `Task` schema.
 * Accessors read/write the raw record directly (no legacy-decorator Babel plugin in this package).
 */
export default class VikunjaTaskModel extends Model implements VikunjaTaskModelInterface {
    static table = TASK;

    static associations: Associations = {
        [PROJECT]: {type: 'belongs_to', key: 'project_id'},
        [TASK_LABEL]: {type: 'has_many', foreignKey: 'task_id'},
        [TASK_ASSIGNEE]: {type: 'has_many', foreignKey: 'task_id'},
        [TASK_RELATION]: {type: 'has_many', foreignKey: 'task_id'},
        [TASK_POSITION]: {type: 'has_many', foreignKey: 'task_id'},
        [TASK_BUCKET]: {type: 'has_many', foreignKey: 'task_id'},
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
    get done(): boolean {
        return this.raw.done as boolean;
    }
    set done(value: boolean) {
        this._setRaw('done', value as never);
    }
    get doneAt(): string | undefined {
        return this.raw.done_at as string | undefined;
    }
    set doneAt(value: string | undefined) {
        this._setRaw('done_at', value as never);
    }
    get dueDate(): string | undefined {
        return this.raw.due_date as string | undefined;
    }
    set dueDate(value: string | undefined) {
        this._setRaw('due_date', value as never);
    }
    get startDate(): string | undefined {
        return this.raw.start_date as string | undefined;
    }
    set startDate(value: string | undefined) {
        this._setRaw('start_date', value as never);
    }
    get endDate(): string | undefined {
        return this.raw.end_date as string | undefined;
    }
    set endDate(value: string | undefined) {
        this._setRaw('end_date', value as never);
    }
    get hexColor(): string | undefined {
        return this.raw.hex_color as string | undefined;
    }
    set hexColor(value: string | undefined) {
        this._setRaw('hex_color', value as never);
    }
    get identifier(): string | undefined {
        return this.raw.identifier as string | undefined;
    }
    set identifier(value: string | undefined) {
        this._setRaw('identifier', value as never);
    }
    get taskIndex(): number | undefined {
        return this.raw.task_index as number | undefined;
    }
    set taskIndex(value: number | undefined) {
        this._setRaw('task_index', value as never);
    }
    get isFavorite(): boolean | undefined {
        return this.raw.is_favorite as boolean | undefined;
    }
    set isFavorite(value: boolean | undefined) {
        this._setRaw('is_favorite', value as never);
    }
    get isUnread(): boolean | undefined {
        return this.raw.is_unread as boolean | undefined;
    }
    set isUnread(value: boolean | undefined) {
        this._setRaw('is_unread', value as never);
    }
    get percentDone(): number | undefined {
        return this.raw.percent_done as number | undefined;
    }
    set percentDone(value: number | undefined) {
        this._setRaw('percent_done', value as never);
    }
    get position(): number | undefined {
        return this.raw.position as number | undefined;
    }
    set position(value: number | undefined) {
        this._setRaw('position', value as never);
    }
    get priority(): number | undefined {
        return this.raw.priority as number | undefined;
    }
    set priority(value: number | undefined) {
        this._setRaw('priority', value as never);
    }
    get projectId(): number {
        return this.raw.project_id as number;
    }
    set projectId(value: number) {
        this._setRaw('project_id', value as never);
    }
    get repeatAfter(): number | undefined {
        return this.raw.repeat_after as number | undefined;
    }
    set repeatAfter(value: number | undefined) {
        this._setRaw('repeat_after', value as never);
    }
    get repeatMode(): number | undefined {
        return this.raw.repeat_mode as number | undefined;
    }
    set repeatMode(value: number | undefined) {
        this._setRaw('repeat_mode', value as never);
    }
    get bucketId(): number | undefined {
        return this.raw.bucket_id as number | undefined;
    }
    set bucketId(value: number | undefined) {
        this._setRaw('bucket_id', value as never);
    }
    get coverImageAttachmentId(): number | undefined {
        return this.raw.cover_image_attachment_id as number | undefined;
    }
    set coverImageAttachmentId(value: number | undefined) {
        this._setRaw('cover_image_attachment_id', value as never);
    }
    get commentCount(): number | undefined {
        return this.raw.comment_count as number | undefined;
    }
    set commentCount(value: number | undefined) {
        this._setRaw('comment_count', value as never);
    }
    get timeEntriesCount(): number | undefined {
        return this.raw.time_entries_count as number | undefined;
    }
    set timeEntriesCount(value: number | undefined) {
        this._setRaw('time_entries_count', value as never);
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
    get createdById(): number | undefined {
        return this.raw.created_by_id as number | undefined;
    }
    set createdById(value: number | undefined) {
        this._setRaw('created_by_id', value as never);
    }
    get deletedById(): number | undefined {
        return this.raw.deleted_by_id as number | undefined;
    }
    set deletedById(value: number | undefined) {
        this._setRaw('deleted_by_id', value as never);
    }
    get labels(): Label[] | null {
        try {
            const v = this.raw.labels;
            return v === undefined || v === null || v === '' ? null : (JSON.parse(v as string) as Label[] | null);
        } catch {
            return null;
        }
    }
    set labels(value: Label[] | null) {
        this._setRaw('labels', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get assignees(): User[] | null {
        try {
            const v = this.raw.assignees;
            return v === undefined || v === null || v === '' ? null : (JSON.parse(v as string) as User[] | null);
        } catch {
            return null;
        }
    }
    set assignees(value: User[] | null) {
        this._setRaw('assignees', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get reminders(): TaskReminder[] | null {
        try {
            const v = this.raw.reminders;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as TaskReminder[] | null);
        } catch {
            return null;
        }
    }
    set reminders(value: TaskReminder[] | null) {
        this._setRaw('reminders', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get relatedTasks(): Record<string, Task[] | null> | null {
        try {
            const v = this.raw.related_tasks;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, Task[] | null> | null);
        } catch {
            return null;
        }
    }
    set relatedTasks(value: Record<string, Task[] | null> | null) {
        this._setRaw(
            'related_tasks',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get positions(): TaskPosition[] | null {
        try {
            const v = this.raw.positions;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as TaskPosition[] | null);
        } catch {
            return null;
        }
    }
    set positions(value: TaskPosition[] | null) {
        this._setRaw('positions', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get buckets(): Bucket[] | null {
        try {
            const v = this.raw.buckets;
            return v === undefined || v === null || v === '' ? null : (JSON.parse(v as string) as Bucket[] | null);
        } catch {
            return null;
        }
    }
    set buckets(value: Bucket[] | null) {
        this._setRaw('buckets', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get attachments(): TaskAttachment[] | null {
        try {
            const v = this.raw.attachments;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as TaskAttachment[] | null);
        } catch {
            return null;
        }
    }
    set attachments(value: TaskAttachment[] | null) {
        this._setRaw(
            'attachments',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get comments(): TaskComment[] | null {
        try {
            const v = this.raw.comments;
            return v === undefined || v === null || v === '' ? null : (JSON.parse(v as string) as TaskComment[] | null);
        } catch {
            return null;
        }
    }
    set comments(value: TaskComment[] | null) {
        this._setRaw('comments', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get reactions(): Record<string, User[] | null> | null {
        try {
            const v = this.raw.reactions;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, User[] | null> | null);
        } catch {
            return null;
        }
    }
    set reactions(value: Record<string, User[] | null> | null) {
        this._setRaw('reactions', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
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

    toTask(): Task {
        return {
            id: this.remoteId,
            title: this.title,
            description: this.description,
            done: this.done,
            done_at: this.doneAt,
            due_date: this.dueDate,
            start_date: this.startDate,
            end_date: this.endDate,
            hex_color: this.hexColor,
            identifier: this.identifier,
            index: this.taskIndex,
            is_favorite: this.isFavorite,
            is_unread: this.isUnread,
            percent_done: this.percentDone,
            position: this.position,
            priority: this.priority,
            project_id: this.projectId,
            repeat_after: this.repeatAfter,
            repeat_mode: this.repeatMode,
            bucket_id: this.bucketId,
            cover_image_attachment_id: this.coverImageAttachmentId,
            comment_count: this.commentCount,
            time_entries_count: this.timeEntriesCount,
            created: this.created,
            updated: this.updated,
            deleted_at: this.deletedAt,
            labels: this.labels,
            assignees: this.assignees,
            reminders: this.reminders,
            related_tasks: this.relatedTasks ?? undefined,
            positions: this.positions,
            buckets: this.buckets,
            attachments: this.attachments,
            comments: this.comments,
            reactions: this.reactions ?? undefined,
            subscription: this.subscription ?? undefined,
        };
    }
}
