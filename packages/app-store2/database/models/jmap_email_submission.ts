import {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';
import type {EmailAddress, EmailEnvelope} from '@/client/mail/types';

import {MM_TABLES} from '@/constants/database';
import type JmapEmailSubmissionModelInterface from '@/types/database/models/jmap_email_submission';

const {EMAIL_SUBMISSION} = MM_TABLES.SERVER;

/**
 * A JmapEmailSubmission row ('JmapEmailSubmission'), shaped by Stalwart's JMAP models.
 * Accessors read/write the raw record directly (no legacy decorators here).
 */
export default class JmapEmailSubmissionModel extends Model implements JmapEmailSubmissionModelInterface {
    static table = EMAIL_SUBMISSION;

    static associations: Associations = {};

    private get raw() {
        return this._raw as unknown as Record<string, unknown>;
    }

    get remoteId(): string {
        return this.raw.remote_id as string;
    }
    set remoteId(value: string) {
        this._setRaw('remote_id', value as never);
    }
    get identityId(): string | undefined {
        return this.raw.identity_id as string | undefined;
    }
    set identityId(value: string | undefined) {
        this._setRaw('identity_id', value as never);
    }
    get threadId(): string | undefined {
        return this.raw.thread_id as string | undefined;
    }
    set threadId(value: string | undefined) {
        this._setRaw('thread_id', value as never);
    }
    get emailId(): string | undefined {
        return this.raw.email_id as string | undefined;
    }
    set emailId(value: string | undefined) {
        this._setRaw('email_id', value as never);
    }
    get sendAt(): string | undefined {
        return this.raw.send_at as string | undefined;
    }
    set sendAt(value: string | undefined) {
        this._setRaw('send_at', value as never);
    }
    get undoStatus(): string | undefined {
        return this.raw.undo_status as string | undefined;
    }
    set undoStatus(value: string | undefined) {
        this._setRaw('undo_status', value as never);
    }
    get delivered(): boolean | undefined {
        return this.raw.delivered as boolean | undefined;
    }
    set delivered(value: boolean | undefined) {
        this._setRaw('delivered', value as never);
    }
    get displayed(): boolean | undefined {
        return this.raw.displayed as boolean | undefined;
    }
    set displayed(value: boolean | undefined) {
        this._setRaw('displayed', value as never);
    }
    get envelope(): EmailEnvelope | null {
        try {
            const v = this.raw.envelope;
            return v === undefined || v === null || v === '' ? null : (JSON.parse(v as string) as EmailEnvelope | null);
        } catch {
            return null;
        }
    }
    set envelope(value: EmailEnvelope | null) {
        this._setRaw('envelope', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get mailFrom(): EmailAddress | null {
        try {
            const v = this.raw.mail_from;
            return v === undefined || v === null || v === '' ? null : (JSON.parse(v as string) as EmailAddress | null);
        } catch {
            return null;
        }
    }
    set mailFrom(value: EmailAddress | null) {
        this._setRaw('mail_from', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get rcptTo(): EmailAddress[] | null {
        try {
            const v = this.raw.rcpt_to;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as EmailAddress[] | null);
        } catch {
            return null;
        }
    }
    set rcptTo(value: EmailAddress[] | null) {
        this._setRaw('rcpt_to', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get parameters(): Record<string, unknown> | null {
        try {
            const v = this.raw.parameters;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, unknown> | null);
        } catch {
            return null;
        }
    }
    set parameters(value: Record<string, unknown> | null) {
        this._setRaw(
            'parameters',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get deliveryStatus(): Record<string, unknown> | null {
        try {
            const v = this.raw.delivery_status;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, unknown> | null);
        } catch {
            return null;
        }
    }
    set deliveryStatus(value: Record<string, unknown> | null) {
        this._setRaw(
            'delivery_status',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get dsnBlobIds(): string[] | null {
        try {
            const v = this.raw.dsn_blob_ids;
            return v === undefined || v === null || v === '' ? null : (JSON.parse(v as string) as string[] | null);
        } catch {
            return null;
        }
    }
    set dsnBlobIds(value: string[] | null) {
        this._setRaw(
            'dsn_blob_ids',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get mdnBlobIds(): string[] | null {
        try {
            const v = this.raw.mdn_blob_ids;
            return v === undefined || v === null || v === '' ? null : (JSON.parse(v as string) as string[] | null);
        } catch {
            return null;
        }
    }
    set mdnBlobIds(value: string[] | null) {
        this._setRaw(
            'mdn_blob_ids',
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
