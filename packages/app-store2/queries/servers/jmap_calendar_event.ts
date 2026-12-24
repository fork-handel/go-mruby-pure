import type { Database, Model, Query } from "@nozbe/watermelondb";
import type { Observable } from "rxjs";

import type JmapCalendarEventModel from "@/database/models/jmap_calendar_event";
import type JmapCalendarEventCalendarModel from "@/database/models/jmap_calendar_event_calendar";

/** Read side for JMAP JmapCalendarEvents. Skeleton — see `queries/servers/sync_state.ts`. */

export const getJmapCalendarEventById = async (
  database: Database,
  id: string,
): Promise<JmapCalendarEventModel | undefined> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_calendar_event.getJmapCalendarEventById",
  );
};

export const observeJmapCalendarEvent = (
  database: Database,
  id: string,
): Observable<JmapCalendarEventModel | undefined> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_calendar_event.observeJmapCalendarEvent",
  );
};

export const queryAllJmapCalendarEvents = (
  database: Database,
): Query<JmapCalendarEventModel> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_calendar_event.queryAllJmapCalendarEvents",
  );
};

export const observeJmapCalendarEvents = (
  database: Database,
): Observable<JmapCalendarEventModel[]> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_calendar_event.observeJmapCalendarEvents",
  );
};

export const prepareDeleteJmapCalendarEvent = async (
  row: JmapCalendarEventModel,
): Promise<Model[]> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_calendar_event.prepareDeleteJmapCalendarEvent",
  );
};

export const queryEventsInCalendar = (
  database: Database,
  calendarId: string,
): Query<JmapCalendarEventCalendarModel> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_calendar_event.queryEventsInCalendar",
  );
};

export const queryCalendarsForEvent = (
  database: Database,
  calendarEventId: string,
): Query<JmapCalendarEventCalendarModel> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_calendar_event.queryCalendarsForEvent",
  );
};
