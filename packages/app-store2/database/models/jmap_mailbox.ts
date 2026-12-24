import {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';
import type {MailboxRights} from '@/client/mail/types';

import {MM_TABLES} from '@/constants/database';
import type JmapMailboxModelInterface from '@/types/database/models/jmap_mailbox';

const {MAILBOX, EMAIL_MAILBOX} = MM_TABLES.SERVER;

/**
 * A JmapMailbox row ('JmapMailbox'), shaped by Stalwart's JMAP models.
 * Accessors read/write the raw record directly (no legacy decorators here).
 */
export default class JmapMailboxModel extends Model implements JmapMailboxModelInterface {
    static table = MAILBOX;

    static associations: Associations = {
        [EMAIL_MAILBOX]: {type: 'has_many', foreignKey: 'mailbox_id'},
    };

    private get raw() {
        return this._raw as unknown as Record<string, unknown>;
    }

    get remoteId(): string {
        return this.raw.remote_id as string;
    }
    set remoteId(value: string) {
        this._setRaw('remote_id', value as never);
    }
    get name(): string {
        return this.raw.name as string;
    }
    set name(value: string) {
        this._setRaw('name', value as never);
    }
    get parentId(): string | undefined {
        return this.raw.parent_id as string | undefined;
    }
    set parentId(value: string | undefined) {
        this._setRaw('parent_id', value as never);
    }
    get role(): string | undefined {
        return this.raw.role as string | undefined;
    }
    set role(value: string | undefined) {
        this._setRaw('role', value as never);
    }
    get sortOrder(): number | undefined {
        return this.raw.sort_order as number | undefined;
    }
    set sortOrder(value: number | undefined) {
        this._setRaw('sort_order', value as never);
    }
    get totalEmails(): number | undefined {
        return this.raw.total_emails as number | undefined;
    }
    set totalEmails(value: number | undefined) {
        this._setRaw('total_emails', value as never);
    }
    get unreadEmails(): number | undefined {
        return this.raw.unread_emails as number | undefined;
    }
    set unreadEmails(value: number | undefined) {
        this._setRaw('unread_emails', value as never);
    }
    get totalThreads(): number | undefined {
        return this.raw.total_threads as number | undefined;
    }
    set totalThreads(value: number | undefined) {
        this._setRaw('total_threads', value as never);
    }
    get unreadThreads(): number | undefined {
        return this.raw.unread_threads as number | undefined;
    }
    set unreadThreads(value: number | undefined) {
        this._setRaw('unread_threads', value as never);
    }
    get isSubscribed(): boolean | undefined {
        return this.raw.is_subscribed as boolean | undefined;
    }
    set isSubscribed(value: boolean | undefined) {
        this._setRaw('is_subscribed', value as never);
    }
    get shareWith(): Record<string, string[]> | null {
        try {
            const v = this.raw.share_with;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, string[]> | null);
        } catch {
            return null;
        }
    }
    set shareWith(value: Record<string, string[]> | null) {
        this._setRaw(
            'share_with',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get myRights(): MailboxRights | null {
        try {
            const v = this.raw.my_rights;
            return v === undefined || v === null || v === '' ? null : (JSON.parse(v as string) as MailboxRights | null);
        } catch {
            return null;
        }
    }
    set myRights(value: MailboxRights | null) {
        this._setRaw('my_rights', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get metadata(): Record<string, unknown> | null {
        try {
            const v = this.raw.metadata;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, unknown> | null);
        } catch {
            return null;
        }
    }
    set metadata(value: Record<string, unknown> | null) {
        this._setRaw('metadata', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get privateMetadata(): Record<string, unknown> | null {
        try {
            const v = this.raw.private_metadata;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, unknown> | null);
        } catch {
            return null;
        }
    }
    set privateMetadata(value: Record<string, unknown> | null) {
        this._setRaw(
            'private_metadata',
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
}
