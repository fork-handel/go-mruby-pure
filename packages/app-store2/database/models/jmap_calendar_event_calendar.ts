import {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

import {MM_TABLES} from '@/constants/database';
import type JmapCalendarEventCalendarModelInterface from '@/types/database/models/jmap_calendar_event_calendar';

const {CALENDAR_EVENT_CALENDAR, CALENDAR, CALENDAR_EVENT} = MM_TABLES.SERVER;

/**
 * A JmapCalendarEventCalendar row ('JmapCalendarEventCalendar'), shaped by Stalwart's JMAP models.
 * Accessors read/write the raw record directly (no legacy decorators here).
 */
export default class JmapCalendarEventCalendarModel extends Model implements JmapCalendarEventCalendarModelInterface {
    static table = CALENDAR_EVENT_CALENDAR;

    static associations: Associations = {
        [CALENDAR_EVENT]: {type: 'belongs_to', key: 'calendar_event_id'},
        [CALENDAR]: {type: 'belongs_to', key: 'calendar_id'},
    };

    private get raw() {
        return this._raw as unknown as Record<string, unknown>;
    }

    get calendarEventId(): string {
        return this.raw.calendar_event_id as string;
    }
    set calendarEventId(value: string) {
        this._setRaw('calendar_event_id', value as never);
    }
    get calendarId(): string {
        return this.raw.calendar_id as string;
    }
    set calendarId(value: string) {
        this._setRaw('calendar_id', value as never);
    }
}
