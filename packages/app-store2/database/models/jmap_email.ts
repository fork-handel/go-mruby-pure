import {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';
import type {EmailAddress, EmailBodyValue, EmailPart} from '@/client/mail/types';

import {MM_TABLES} from '@/constants/database';
import type JmapEmailModelInterface from '@/types/database/models/jmap_email';

const {EMAIL, EMAIL_MAILBOX, THREAD} = MM_TABLES.SERVER;

/**
 * A JmapEmail row ('JmapEmail'), shaped by Stalwart's JMAP models.
 * Accessors read/write the raw record directly (no legacy decorators here).
 */
export default class JmapEmailModel extends Model implements JmapEmailModelInterface {
    static table = EMAIL;

    static associations: Associations = {
        [THREAD]: {type: 'belongs_to', key: 'thread_id'},
        [EMAIL_MAILBOX]: {type: 'has_many', foreignKey: 'email_id'},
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
    get threadId(): string | undefined {
        return this.raw.thread_id as string | undefined;
    }
    set threadId(value: string | undefined) {
        this._setRaw('thread_id', value as never);
    }
    get blobId(): string | undefined {
        return this.raw.blob_id as string | undefined;
    }
    set blobId(value: string | undefined) {
        this._setRaw('blob_id', value as never);
    }
    get size(): number | undefined {
        return this.raw.size as number | undefined;
    }
    set size(value: number | undefined) {
        this._setRaw('size', value as never);
    }
    get receivedAt(): string | undefined {
        return this.raw.received_at as string | undefined;
    }
    set receivedAt(value: string | undefined) {
        this._setRaw('received_at', value as never);
    }
    get sentAt(): string | undefined {
        return this.raw.sent_at as string | undefined;
    }
    set sentAt(value: string | undefined) {
        this._setRaw('sent_at', value as never);
    }
    get subject(): string | undefined {
        return this.raw.subject as string | undefined;
    }
    set subject(value: string | undefined) {
        this._setRaw('subject', value as never);
    }
    get preview(): string | undefined {
        return this.raw.preview as string | undefined;
    }
    set preview(value: string | undefined) {
        this._setRaw('preview', value as never);
    }
    get hasAttachment(): boolean | undefined {
        return this.raw.has_attachment as boolean | undefined;
    }
    set hasAttachment(value: boolean | undefined) {
        this._setRaw('has_attachment', value as never);
    }
    get messageId(): string[] | null {
        try {
            const v = this.raw.message_id;
            return v === undefined || v === null || v === '' ? null : (JSON.parse(v as string) as string[] | null);
        } catch {
            return null;
        }
    }
    set messageId(value: string[] | null) {
        this._setRaw(
            'message_id',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get inReplyTo(): string[] | null {
        try {
            const v = this.raw.in_reply_to;
            return v === undefined || v === null || v === '' ? null : (JSON.parse(v as string) as string[] | null);
        } catch {
            return null;
        }
    }
    set inReplyTo(value: string[] | null) {
        this._setRaw(
            'in_reply_to',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get references(): string[] | null {
        try {
            const v = this.raw.references;
            return v === undefined || v === null || v === '' ? null : (JSON.parse(v as string) as string[] | null);
        } catch {
            return null;
        }
    }
    set references(value: string[] | null) {
        this._setRaw(
            'references',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get keywords(): Record<string, boolean> | null {
        try {
            const v = this.raw.keywords;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, boolean> | null);
        } catch {
            return null;
        }
    }
    set keywords(value: Record<string, boolean> | null) {
        this._setRaw('keywords', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get mailboxIds(): Record<string, boolean> | null {
        try {
            const v = this.raw.mailbox_ids;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, boolean> | null);
        } catch {
            return null;
        }
    }
    set mailboxIds(value: Record<string, boolean> | null) {
        this._setRaw(
            'mailbox_ids',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get sender(): EmailAddress[] | null {
        try {
            const v = this.raw.sender;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as EmailAddress[] | null);
        } catch {
            return null;
        }
    }
    set sender(value: EmailAddress[] | null) {
        this._setRaw('sender', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get from(): EmailAddress[] | null {
        try {
            const v = this.raw.from;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as EmailAddress[] | null);
        } catch {
            return null;
        }
    }
    set from(value: EmailAddress[] | null) {
        this._setRaw('from', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get to(): EmailAddress[] | null {
        try {
            const v = this.raw.to;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as EmailAddress[] | null);
        } catch {
            return null;
        }
    }
    set to(value: EmailAddress[] | null) {
        this._setRaw('to', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get cc(): EmailAddress[] | null {
        try {
            const v = this.raw.cc;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as EmailAddress[] | null);
        } catch {
            return null;
        }
    }
    set cc(value: EmailAddress[] | null) {
        this._setRaw('cc', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get bcc(): EmailAddress[] | null {
        try {
            const v = this.raw.bcc;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as EmailAddress[] | null);
        } catch {
            return null;
        }
    }
    set bcc(value: EmailAddress[] | null) {
        this._setRaw('bcc', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get replyTo(): EmailAddress[] | null {
        try {
            const v = this.raw.reply_to;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as EmailAddress[] | null);
        } catch {
            return null;
        }
    }
    set replyTo(value: EmailAddress[] | null) {
        this._setRaw('reply_to', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get textBody(): EmailPart[] | null {
        try {
            const v = this.raw.text_body;
            return v === undefined || v === null || v === '' ? null : (JSON.parse(v as string) as EmailPart[] | null);
        } catch {
            return null;
        }
    }
    set textBody(value: EmailPart[] | null) {
        this._setRaw('text_body', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get htmlBody(): EmailPart[] | null {
        try {
            const v = this.raw.html_body;
            return v === undefined || v === null || v === '' ? null : (JSON.parse(v as string) as EmailPart[] | null);
        } catch {
            return null;
        }
    }
    set htmlBody(value: EmailPart[] | null) {
        this._setRaw('html_body', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get attachments(): EmailPart[] | null {
        try {
            const v = this.raw.attachments;
            return v === undefined || v === null || v === '' ? null : (JSON.parse(v as string) as EmailPart[] | null);
        } catch {
            return null;
        }
    }
    set attachments(value: EmailPart[] | null) {
        this._setRaw(
            'attachments',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get headers(): Record<string, string[]> | null {
        try {
            const v = this.raw.headers;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, string[]> | null);
        } catch {
            return null;
        }
    }
    set headers(value: Record<string, string[]> | null) {
        this._setRaw('headers', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get bodyValues(): Record<string, EmailBodyValue> | null {
        try {
            const v = this.raw.body_values;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, EmailBodyValue> | null);
        } catch {
            return null;
        }
    }
    set bodyValues(value: Record<string, EmailBodyValue> | null) {
        this._setRaw(
            'body_values',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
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
