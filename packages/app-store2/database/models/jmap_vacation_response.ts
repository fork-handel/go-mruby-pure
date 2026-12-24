import {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

import {MM_TABLES} from '@/constants/database';
import type JmapVacationResponseModelInterface from '@/types/database/models/jmap_vacation_response';

const {VACATION_RESPONSE} = MM_TABLES.SERVER;

/**
 * A JmapVacationResponse row ('JmapVacationResponse'), shaped by Stalwart's JMAP models.
 * Accessors read/write the raw record directly (no legacy decorators here).
 */
export default class JmapVacationResponseModel extends Model implements JmapVacationResponseModelInterface {
    static table = VACATION_RESPONSE;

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
    get isEnabled(): boolean | undefined {
        return this.raw.is_enabled as boolean | undefined;
    }
    set isEnabled(value: boolean | undefined) {
        this._setRaw('is_enabled', value as never);
    }
    get fromDate(): string | undefined {
        return this.raw.from_date as string | undefined;
    }
    set fromDate(value: string | undefined) {
        this._setRaw('from_date', value as never);
    }
    get toDate(): string | undefined {
        return this.raw.to_date as string | undefined;
    }
    set toDate(value: string | undefined) {
        this._setRaw('to_date', value as never);
    }
    get subject(): string | undefined {
        return this.raw.subject as string | undefined;
    }
    set subject(value: string | undefined) {
        this._setRaw('subject', value as never);
    }
    get textBody(): string | undefined {
        return this.raw.text_body as string | undefined;
    }
    set textBody(value: string | undefined) {
        this._setRaw('text_body', value as never);
    }
    get htmlBody(): string | undefined {
        return this.raw.html_body as string | undefined;
    }
    set htmlBody(value: string | undefined) {
        this._setRaw('html_body', value as never);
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
