import type {Model} from '@nozbe/watermelondb';

export default interface JmapCalendarEventCalendarModelInterface extends Model {
    calendarEventId: string;
    calendarId: string;
}
