import {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';
import type {CalendarAlert, CalendarRights} from '@/client/calendar/types';

import {MM_TABLES} from '@/constants/database';
import type JmapCalendarModelInterface from '@/types/database/models/jmap_calendar';

const {CALENDAR, CALENDAR_EVENT_CALENDAR} = MM_TABLES.SERVER;

/**
 * A JmapCalendar row ('JmapCalendar'), shaped by Stalwart's JMAP models.
 * Accessors read/write the raw record directly (no legacy decorators here).
 */
export default class JmapCalendarModel extends Model implements JmapCalendarModelInterface {
    static table = CALENDAR;

    static associations: Associations = {
        [CALENDAR_EVENT_CALENDAR]: {type: 'has_many', foreignKey: 'calendar_id'},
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
    get description(): string | undefined {
        return this.raw.description as string | undefined;
    }
    set description(value: string | undefined) {
        this._setRaw('description', value as never);
    }
    get color(): string | undefined {
        return this.raw.color as string | undefined;
    }
    set color(value: string | undefined) {
        this._setRaw('color', value as never);
    }
    get sortOrder(): number | undefined {
        return this.raw.sort_order as number | undefined;
    }
    set sortOrder(value: number | undefined) {
        this._setRaw('sort_order', value as never);
    }
    get isSubscribed(): boolean | undefined {
        return this.raw.is_subscribed as boolean | undefined;
    }
    set isSubscribed(value: boolean | undefined) {
        this._setRaw('is_subscribed', value as never);
    }
    get isVisible(): boolean | undefined {
        return this.raw.is_visible as boolean | undefined;
    }
    set isVisible(value: boolean | undefined) {
        this._setRaw('is_visible', value as never);
    }
    get isDefault(): boolean | undefined {
        return this.raw.is_default as boolean | undefined;
    }
    set isDefault(value: boolean | undefined) {
        this._setRaw('is_default', value as never);
    }
    get includeInAvailability(): string | undefined {
        return this.raw.include_in_availability as string | undefined;
    }
    set includeInAvailability(value: string | undefined) {
        this._setRaw('include_in_availability', value as never);
    }
    get timeZone(): string | undefined {
        return this.raw.time_zone as string | undefined;
    }
    set timeZone(value: string | undefined) {
        this._setRaw('time_zone', value as never);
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
    get myRights(): CalendarRights | null {
        try {
            const v = this.raw.my_rights;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as CalendarRights | null);
        } catch {
            return null;
        }
    }
    set myRights(value: CalendarRights | null) {
        this._setRaw('my_rights', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get defaultAlertsWithTime(): CalendarAlert[] | null {
        try {
            const v = this.raw.default_alerts_with_time;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as CalendarAlert[] | null);
        } catch {
            return null;
        }
    }
    set defaultAlertsWithTime(value: CalendarAlert[] | null) {
        this._setRaw(
            'default_alerts_with_time',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get defaultAlertsWithoutTime(): CalendarAlert[] | null {
        try {
            const v = this.raw.default_alerts_without_time;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as CalendarAlert[] | null);
        } catch {
            return null;
        }
    }
    set defaultAlertsWithoutTime(value: CalendarAlert[] | null) {
        this._setRaw(
            'default_alerts_without_time',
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
