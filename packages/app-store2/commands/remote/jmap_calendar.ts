import type { Calendar, CalendarEventObject } from "@/client/calendar/types";

/**
 * Remote JMAP calendar commands (Stalwart: `crates/jmap/src/calendar|calendar_event`).
 * `dbKey` selects the DatabaseManager entry; the JMAP client is resolved from
 * `NetworkManager.getJmapClient(dbKey)`. Skeleton only.
 */

export const fetchCalendars = async (
  dbKey: string,
  ids: string[] | null = null,
  fetchOnly = false,
): Promise<{ calendars?: Calendar[]; error?: unknown }> => {
  throw new Error(
    "Not implemented: commands/remote/jmap_calendar.fetchCalendars",
  );
};

export const fetchCalendar = async (
  dbKey: string,
  calendarId: string,
  fetchOnly = false,
): Promise<{ calendar?: Calendar; error?: unknown }> => {
  throw new Error(
    "Not implemented: commands/remote/jmap_calendar.fetchCalendar",
  );
};

export const createCalendar = async (
  dbKey: string,
  calendar: Calendar,
): Promise<{ calendar?: Calendar; error?: unknown }> => {
  throw new Error(
    "Not implemented: commands/remote/jmap_calendar.createCalendar",
  );
};

export const updateCalendar = async (
  dbKey: string,
  calendarId: string,
  calendar: Calendar,
): Promise<{ calendar?: Calendar; error?: unknown }> => {
  throw new Error(
    "Not implemented: commands/remote/jmap_calendar.updateCalendar",
  );
};

export const deleteCalendar = async (
  dbKey: string,
  calendarId: string,
): Promise<{ error?: unknown }> => {
  throw new Error(
    "Not implemented: commands/remote/jmap_calendar.deleteCalendar",
  );
};

export const fetchCalendarEvents = async (
  dbKey: string,
  filter?: Record<string, unknown>,
  sort?: Array<{ property: string; isAscending?: boolean }>,
  fetchOnly = false,
): Promise<{ events?: CalendarEventObject[]; error?: unknown }> => {
  throw new Error(
    "Not implemented: commands/remote/jmap_calendar.fetchCalendarEvents",
  );
};

export const fetchCalendarEvent = async (
  dbKey: string,
  eventId: string,
  fetchOnly = false,
): Promise<{ event?: CalendarEventObject; error?: unknown }> => {
  throw new Error(
    "Not implemented: commands/remote/jmap_calendar.fetchCalendarEvent",
  );
};

export const createCalendarEvent = async (
  dbKey: string,
  event: CalendarEventObject,
): Promise<{ event?: CalendarEventObject; error?: unknown }> => {
  throw new Error(
    "Not implemented: commands/remote/jmap_calendar.createCalendarEvent",
  );
};

export const updateCalendarEvent = async (
  dbKey: string,
  eventId: string,
  event: CalendarEventObject,
): Promise<{ event?: CalendarEventObject; error?: unknown }> => {
  throw new Error(
    "Not implemented: commands/remote/jmap_calendar.updateCalendarEvent",
  );
};

export const deleteCalendarEvent = async (
  dbKey: string,
  eventId: string,
): Promise<{ error?: unknown }> => {
  throw new Error(
    "Not implemented: commands/remote/jmap_calendar.deleteCalendarEvent",
  );
};
