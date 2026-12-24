import {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

import type {User} from '@/client/tasks/types';
import {MM_TABLES} from '@/constants/database';
import type VikunjaUserModelInterface from '@/types/database/models/user';

const {USER} = MM_TABLES.SERVER;

/**
 * A User row ('User'), shaped by Vikunja's OpenAPI v2.9.1 `User` schema.
 * Accessors read/write the raw record directly (no legacy-decorator Babel plugin in this package).
 */
export default class VikunjaUserModel extends Model implements VikunjaUserModelInterface {
    static table = USER;

    static associations: Associations = {};

    private get raw() {
        return this._raw as unknown as Record<string, unknown>;
    }

    get remoteId(): number {
        return this.raw.remote_id as number;
    }
    set remoteId(value: number) {
        this._setRaw('remote_id', value as never);
    }
    get username(): string {
        return this.raw.username as string;
    }
    set username(value: string) {
        this._setRaw('username', value as never);
    }
    get name(): string | undefined {
        return this.raw.name as string | undefined;
    }
    set name(value: string | undefined) {
        this._setRaw('name', value as never);
    }
    get email(): string | undefined {
        return this.raw.email as string | undefined;
    }
    set email(value: string | undefined) {
        this._setRaw('email', value as never);
    }
    get botOwnerId(): number | undefined {
        return this.raw.bot_owner_id as number | undefined;
    }
    set botOwnerId(value: number | undefined) {
        this._setRaw('bot_owner_id', value as never);
    }
    get botOwner(): User | null {
        try {
            const v = this.raw.bot_owner;
            return v === undefined || v === null || v === '' ? null : (JSON.parse(v as string) as User | null);
        } catch {
            return null;
        }
    }
    set botOwner(value: User | null) {
        this._setRaw('bot_owner', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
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
