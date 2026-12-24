import {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

import {MM_TABLES} from '@/constants/database';
import type JmapThreadModelInterface from '@/types/database/models/jmap_thread';

const {THREAD, EMAIL} = MM_TABLES.SERVER;

/**
 * A JmapThread row ('JmapThread'), shaped by Stalwart's JMAP models.
 * Accessors read/write the raw record directly (no legacy decorators here).
 */
export default class JmapThreadModel extends Model implements JmapThreadModelInterface {
    static table = THREAD;

    static associations: Associations = {
        [EMAIL]: {type: 'has_many', foreignKey: 'thread_id'},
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
    get emailIds(): string[] | null {
        try {
            const v = this.raw.email_ids;
            return v === undefined || v === null || v === '' ? null : (JSON.parse(v as string) as string[] | null);
        } catch {
            return null;
        }
    }
    set emailIds(value: string[] | null) {
        this._setRaw('email_ids', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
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
