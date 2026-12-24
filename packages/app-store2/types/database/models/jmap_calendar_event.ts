import type Model from '@nozbe/watermelondb/Model';
import type {CalendarAlert, JSCalendarLocation, JSCalendarParticipant} from '@/client/calendar/types';

export default interface JmapCalendarEventModelInterface extends Model {
    remoteId: string;
    uid: string | undefined;
    title: string | undefined;
    created: string | undefined;
    updated: string | undefined;
    utcStart: string | undefined;
    utcEnd: string | undefined;
    prodId: string | undefined;
    sequence: number | undefined;
    priority: number | undefined;
    isDraft: boolean | undefined;
    isOrigin: boolean | undefined;
    useDefaultAlerts: boolean | undefined;
    showWithoutTime: boolean | undefined;
    status: string | undefined;
    freeBusyStatus: string | undefined;
    privacy: string | undefined;
    progress: string | undefined;
    percentComplete: number | undefined;
    calendarIds: Record<string, boolean> | null | undefined;
    alerts: Record<string, CalendarAlert | null> | null | undefined;
    locations: Record<string, JSCalendarLocation | null> | null | undefined;
    virtualLocations: Record<string, unknown> | null | undefined;
    participants: Record<string, JSCalendarParticipant | null> | null | undefined;
    recurrenceRule: Record<string, unknown> | null | undefined;
    recurrenceOverrides: Record<string, unknown> | null | undefined;
    relatedTo: Record<string, unknown> | null | undefined;
    links: Record<string, unknown> | null | undefined;
    keywords: Record<string, boolean> | null | undefined;
    categories: Record<string, unknown> | null | undefined;
    metadata: Record<string, unknown> | null | undefined;
    privateMetadata: Record<string, unknown> | null | undefined;
    rawJson: string;
    lastFetchedAt: number;
}
