import type Model from '@nozbe/watermelondb/Model';

export default interface JmapCalendarEventCalendarModelInterface extends Model {
    calendarEventId: string;
    calendarId: string;
}
