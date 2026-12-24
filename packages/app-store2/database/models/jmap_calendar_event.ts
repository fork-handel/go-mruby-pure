import {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';
import type {CalendarAlert, JSCalendarLocation, JSCalendarParticipant} from '@/client/calendar/types';

import {MM_TABLES} from '@/constants/database';
import type JmapCalendarEventModelInterface from '@/types/database/models/jmap_calendar_event';

const {CALENDAR_EVENT, CALENDAR_EVENT_CALENDAR} = MM_TABLES.SERVER;

/**
 * A JmapCalendarEvent row ('JmapCalendarEvent'), shaped by Stalwart's JMAP models.
 * Accessors read/write the raw record directly (no legacy decorators here).
 */
export default class JmapCalendarEventModel extends Model implements JmapCalendarEventModelInterface {
    static table = CALENDAR_EVENT;

    static associations: Associations = {
        [CALENDAR_EVENT_CALENDAR]: {
            type: 'has_many',
            foreignKey: 'calendar_event_id',
        },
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
    get uid(): string | undefined {
        return this.raw.uid as string | undefined;
    }
    set uid(value: string | undefined) {
        this._setRaw('uid', value as never);
    }
    get title(): string | undefined {
        return this.raw.title as string | undefined;
    }
    set title(value: string | undefined) {
        this._setRaw('title', value as never);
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
    get utcStart(): string | undefined {
        return this.raw.utc_start as string | undefined;
    }
    set utcStart(value: string | undefined) {
        this._setRaw('utc_start', value as never);
    }
    get utcEnd(): string | undefined {
        return this.raw.utc_end as string | undefined;
    }
    set utcEnd(value: string | undefined) {
        this._setRaw('utc_end', value as never);
    }
    get prodId(): string | undefined {
        return this.raw.prod_id as string | undefined;
    }
    set prodId(value: string | undefined) {
        this._setRaw('prod_id', value as never);
    }
    get sequence(): number | undefined {
        return this.raw.sequence as number | undefined;
    }
    set sequence(value: number | undefined) {
        this._setRaw('sequence', value as never);
    }
    get priority(): number | undefined {
        return this.raw.priority as number | undefined;
    }
    set priority(value: number | undefined) {
        this._setRaw('priority', value as never);
    }
    get isDraft(): boolean | undefined {
        return this.raw.is_draft as boolean | undefined;
    }
    set isDraft(value: boolean | undefined) {
        this._setRaw('is_draft', value as never);
    }
    get isOrigin(): boolean | undefined {
        return this.raw.is_origin as boolean | undefined;
    }
    set isOrigin(value: boolean | undefined) {
        this._setRaw('is_origin', value as never);
    }
    get useDefaultAlerts(): boolean | undefined {
        return this.raw.use_default_alerts as boolean | undefined;
    }
    set useDefaultAlerts(value: boolean | undefined) {
        this._setRaw('use_default_alerts', value as never);
    }
    get showWithoutTime(): boolean | undefined {
        return this.raw.show_without_time as boolean | undefined;
    }
    set showWithoutTime(value: boolean | undefined) {
        this._setRaw('show_without_time', value as never);
    }
    get status(): string | undefined {
        return this.raw.status as string | undefined;
    }
    set status(value: string | undefined) {
        this._setRaw('status', value as never);
    }
    get freeBusyStatus(): string | undefined {
        return this.raw.free_busy_status as string | undefined;
    }
    set freeBusyStatus(value: string | undefined) {
        this._setRaw('free_busy_status', value as never);
    }
    get privacy(): string | undefined {
        return this.raw.privacy as string | undefined;
    }
    set privacy(value: string | undefined) {
        this._setRaw('privacy', value as never);
    }
    get progress(): string | undefined {
        return this.raw.progress as string | undefined;
    }
    set progress(value: string | undefined) {
        this._setRaw('progress', value as never);
    }
    get percentComplete(): number | undefined {
        return this.raw.percent_complete as number | undefined;
    }
    set percentComplete(value: number | undefined) {
        this._setRaw('percent_complete', value as never);
    }
    get calendarIds(): Record<string, boolean> | null {
        try {
            const v = this.raw.calendar_ids;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, boolean> | null);
        } catch {
            return null;
        }
    }
    set calendarIds(value: Record<string, boolean> | null) {
        this._setRaw(
            'calendar_ids',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get alerts(): Record<string, CalendarAlert | null> | null {
        try {
            const v = this.raw.alerts;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, CalendarAlert | null> | null);
        } catch {
            return null;
        }
    }
    set alerts(value: Record<string, CalendarAlert | null> | null) {
        this._setRaw('alerts', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get locations(): Record<string, JSCalendarLocation | null> | null {
        try {
            const v = this.raw.locations;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, JSCalendarLocation | null> | null);
        } catch {
            return null;
        }
    }
    set locations(value: Record<string, JSCalendarLocation | null> | null) {
        this._setRaw('locations', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get virtualLocations(): Record<string, unknown> | null {
        try {
            const v = this.raw.virtual_locations;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, unknown> | null);
        } catch {
            return null;
        }
    }
    set virtualLocations(value: Record<string, unknown> | null) {
        this._setRaw(
            'virtual_locations',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get participants(): Record<string, JSCalendarParticipant | null> | null {
        try {
            const v = this.raw.participants;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, JSCalendarParticipant | null> | null);
        } catch {
            return null;
        }
    }
    set participants(value: Record<string, JSCalendarParticipant | null> | null) {
        this._setRaw(
            'participants',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get recurrenceRule(): Record<string, unknown> | null {
        try {
            const v = this.raw.recurrence_rule;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, unknown> | null);
        } catch {
            return null;
        }
    }
    set recurrenceRule(value: Record<string, unknown> | null) {
        this._setRaw(
            'recurrence_rule',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get recurrenceOverrides(): Record<string, unknown> | null {
        try {
            const v = this.raw.recurrence_overrides;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, unknown> | null);
        } catch {
            return null;
        }
    }
    set recurrenceOverrides(value: Record<string, unknown> | null) {
        this._setRaw(
            'recurrence_overrides',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get relatedTo(): Record<string, unknown> | null {
        try {
            const v = this.raw.related_to;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, unknown> | null);
        } catch {
            return null;
        }
    }
    set relatedTo(value: Record<string, unknown> | null) {
        this._setRaw(
            'related_to',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get links(): Record<string, unknown> | null {
        try {
            const v = this.raw.links;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, unknown> | null);
        } catch {
            return null;
        }
    }
    set links(value: Record<string, unknown> | null) {
        this._setRaw('links', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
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
    get categories(): Record<string, unknown> | null {
        try {
            const v = this.raw.categories;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, unknown> | null);
        } catch {
            return null;
        }
    }
    set categories(value: Record<string, unknown> | null) {
        this._setRaw(
            'categories',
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
