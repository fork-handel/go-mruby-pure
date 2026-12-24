import type Model from '@nozbe/watermelondb/Model';
import type {CalendarAlert, CalendarRights} from '@/client/calendar/types';

export default interface JmapCalendarModelInterface extends Model {
    remoteId: string;
    name: string;
    description: string | undefined;
    color: string | undefined;
    sortOrder: number | undefined;
    isSubscribed: boolean | undefined;
    isVisible: boolean | undefined;
    isDefault: boolean | undefined;
    includeInAvailability: string | undefined;
    timeZone: string | undefined;
    shareWith: Record<string, string[]> | null | undefined;
    myRights: CalendarRights | null | undefined;
    defaultAlertsWithTime: CalendarAlert[] | null | undefined;
    defaultAlertsWithoutTime: CalendarAlert[] | null | undefined;
    metadata: Record<string, unknown> | null | undefined;
    privateMetadata: Record<string, unknown> | null | undefined;
    rawJson: string;
    lastFetchedAt: number;
}
