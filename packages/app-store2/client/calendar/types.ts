// JMAP calendar wire types, following Stalwart's models
// (crates/jmap-proto/src/object/calendar.rs + calendar_event.rs over
// crates/calcard/src/jscalendar — the JSCalendar object, RFC 8984).

export type JmapId = string;

export interface CalendarRights {
    mayReadFreeBusy?: boolean;
    mayReadItems?: boolean;
    mayWriteAll?: boolean;
    mayWriteOwn?: boolean;
    mayUpdatePrivate?: boolean;
    mayRSVP?: boolean;
    mayShare?: boolean;
    mayDelete?: boolean;
    maySetMetadata?: boolean;
    [key: string]: unknown;
}

export type CalendarAlert = {
    when?: string;
    trigger?: string;
    offset?: string;
    relativeTo?: string;
    action?: string;
    '@type'?: string;
    [key: string]: unknown;
};

export interface Calendar {
    id: JmapId;
    name: string;
    description?: string | null;
    color?: string | null;
    sortOrder?: number | null;
    isSubscribed?: boolean | null;
    isVisible?: boolean | null;
    isDefault?: boolean | null;
    includeInAvailability?: string | null;
    defaultAlertsWithTime?: CalendarAlert[] | null;
    defaultAlertsWithoutTime?: CalendarAlert[] | null;
    timeZone?: string | null;
    shareWith?: Record<string, string[]> | null;
    myRights?: CalendarRights | null;
    metadata?: Record<string, unknown> | null;
    privateMetadata?: Record<string, unknown> | null;
    [key: string]: unknown;
}

export interface JSCalendarLocation {
    name?: string;
    coordinates?: string;
    timeZone?: string;
    '@type'?: string;
    [key: string]: unknown;
}

export interface JSCalendarParticipant {
    name?: string;
    email?: string;
    roles?: Record<string, boolean>;
    participationStatus?: string;
    kind?: string;
    sendTo?: string;
    scheduleAgent?: string;
    [key: string]: unknown;
}

/** A JSCalendar event object plus its JMAP CalendarEvent properties (calendarIds, utcStart/utcEnd, …). */
export interface CalendarEventObject {
    '@type'?: string;
    id: JmapId;
    uid?: string;
    created?: string;
    updated?: string;
    prodId?: string;
    title?: string | null;
    description?: string | null;
    descriptionContentType?: string | null;
    start?: string | null;
    timeZone?: string | null;
    duration?: string | null;
    due?: string | null;
    calendarIds?: Record<string, boolean> | null;
    utcStart?: string | null;
    utcEnd?: string | null;
    locations?: Record<string, JSCalendarLocation | null> | null;
    virtualLocations?: Record<string, unknown> | null;
    mainLocationId?: string | null;
    alerts?: Record<string, CalendarAlert | null> | null;
    participants?: Record<string, JSCalendarParticipant | null> | null;
    recurrenceRule?: Record<string, unknown> | null;
    recurrenceOverrides?: Record<string, unknown> | null;
    relatedTo?: Record<string, unknown> | null;
    links?: Record<string, unknown> | null;
    keywords?: Record<string, boolean> | null;
    categories?: Record<string, unknown> | null;
    sequence?: number;
    priority?: number;
    isDraft?: boolean;
    isOrigin?: boolean;
    useDefaultAlerts?: boolean;
    showWithoutTime?: boolean;
    status?: string;
    freeBusyStatus?: string;
    privacy?: string;
    progress?: string;
    percentComplete?: number;
    metadata?: Record<string, unknown> | null;
    privateMetadata?: Record<string, unknown> | null;
    [key: string]: unknown;
}
