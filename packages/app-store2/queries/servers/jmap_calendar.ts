import type { Database, Model, Query } from "@nozbe/watermelondb";
import type { Observable } from "rxjs";

import type JmapCalendarModel from "@/database/models/jmap_calendar";

/** Read side for JMAP JmapCalendars. Skeleton — see `queries/servers/sync_state.ts`. */

export const getJmapCalendarById = async (
  database: Database,
  id: string,
): Promise<JmapCalendarModel | undefined> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_calendar.getJmapCalendarById",
  );
};

export const observeJmapCalendar = (
  database: Database,
  id: string,
): Observable<JmapCalendarModel | undefined> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_calendar.observeJmapCalendar",
  );
};

export const queryAllJmapCalendars = (
  database: Database,
): Query<JmapCalendarModel> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_calendar.queryAllJmapCalendars",
  );
};

export const observeJmapCalendars = (
  database: Database,
): Observable<JmapCalendarModel[]> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_calendar.observeJmapCalendars",
  );
};

export const prepareDeleteJmapCalendar = async (
  row: JmapCalendarModel,
): Promise<Model[]> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_calendar.prepareDeleteJmapCalendar",
  );
};
