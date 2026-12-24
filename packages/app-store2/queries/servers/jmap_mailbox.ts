import type { Database, Model, Query } from "@nozbe/watermelondb";
import type { Observable } from "rxjs";

import type JmapMailboxModel from "@/database/models/jmap_mailbox";

/** Read side for JMAP JmapMailboxs. Skeleton — see `queries/servers/sync_state.ts`. */

export const getJmapMailboxById = async (
  database: Database,
  id: string,
): Promise<JmapMailboxModel | undefined> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_mailbox.getJmapMailboxById",
  );
};

export const observeJmapMailbox = (
  database: Database,
  id: string,
): Observable<JmapMailboxModel | undefined> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_mailbox.observeJmapMailbox",
  );
};

export const queryAllJmapMailboxes = (
  database: Database,
): Query<JmapMailboxModel> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_mailbox.queryAllJmapMailboxes",
  );
};

export const observeJmapMailboxes = (
  database: Database,
): Observable<JmapMailboxModel[]> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_mailbox.observeJmapMailboxes",
  );
};

export const prepareDeleteJmapMailbox = async (
  row: JmapMailboxModel,
): Promise<Model[]> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_mailbox.prepareDeleteJmapMailbox",
  );
};
