import type { Database, Model, Query } from "@nozbe/watermelondb";
import type { Observable } from "rxjs";

import type JmapThreadModel from "@/database/models/jmap_thread";

/** Read side for JMAP JmapThreads. Skeleton — see `queries/servers/sync_state.ts`. */

export const getJmapThreadById = async (
  database: Database,
  id: string,
): Promise<JmapThreadModel | undefined> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_thread.getJmapThreadById",
  );
};

export const observeJmapThread = (
  database: Database,
  id: string,
): Observable<JmapThreadModel | undefined> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_thread.observeJmapThread",
  );
};

export const queryAllJmapThreads = (
  database: Database,
): Query<JmapThreadModel> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_thread.queryAllJmapThreads",
  );
};

export const observeJmapThreads = (
  database: Database,
): Observable<JmapThreadModel[]> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_thread.observeJmapThreads",
  );
};

export const prepareDeleteJmapThread = async (
  row: JmapThreadModel,
): Promise<Model[]> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_thread.prepareDeleteJmapThread",
  );
};
