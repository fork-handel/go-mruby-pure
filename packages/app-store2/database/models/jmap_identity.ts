import {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';
import type {EmailAddress} from '@/client/mail/types';

import {MM_TABLES} from '@/constants/database';
import type JmapIdentityModelInterface from '@/types/database/models/jmap_identity';

const {IDENTITY} = MM_TABLES.SERVER;

/**
 * A JmapIdentity row ('JmapIdentity'), shaped by Stalwart's JMAP models.
 * Accessors read/write the raw record directly (no legacy decorators here).
 */
export default class JmapIdentityModel extends Model implements JmapIdentityModelInterface {
    static table = IDENTITY;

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
    get name(): string | undefined {
        return this.raw.name as string | undefined;
    }
    set name(value: string | undefined) {
        this._setRaw('name', value as never);
    }
    get email(): string {
        return this.raw.email as string;
    }
    set email(value: string) {
        this._setRaw('email', value as never);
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
    get textSignature(): string | undefined {
        return this.raw.text_signature as string | undefined;
    }
    set textSignature(value: string | undefined) {
        this._setRaw('text_signature', value as never);
    }
    get htmlSignature(): string | undefined {
        return this.raw.html_signature as string | undefined;
    }
    set htmlSignature(value: string | undefined) {
        this._setRaw('html_signature', value as never);
    }
    get mayDelete(): boolean | undefined {
        return this.raw.may_delete as boolean | undefined;
    }
    set mayDelete(value: boolean | undefined) {
        this._setRaw('may_delete', value as never);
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
