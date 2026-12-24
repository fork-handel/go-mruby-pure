import type { Database, Model, Query } from "@nozbe/watermelondb";
import type { Observable } from "rxjs";

import type JmapEmailModel from "@/database/models/jmap_email";
import type JmapEmailMailboxModel from "@/database/models/jmap_email_mailbox";

/** Read side for JMAP JmapEmails. Skeleton — see `queries/servers/sync_state.ts`. */

export const getJmapEmailById = async (
  database: Database,
  id: string,
): Promise<JmapEmailModel | undefined> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_email.getJmapEmailById",
  );
};

export const observeJmapEmail = (
  database: Database,
  id: string,
): Observable<JmapEmailModel | undefined> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_email.observeJmapEmail",
  );
};

export const queryAllJmapEmails = (
  database: Database,
): Query<JmapEmailModel> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_email.queryAllJmapEmails",
  );
};

export const observeJmapEmails = (
  database: Database,
): Observable<JmapEmailModel[]> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_email.observeJmapEmails",
  );
};

export const prepareDeleteJmapEmail = async (
  row: JmapEmailModel,
): Promise<Model[]> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_email.prepareDeleteJmapEmail",
  );
};

export const queryEmailsInMailbox = (
  database: Database,
  mailboxId: string,
): Query<JmapEmailMailboxModel> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_email.queryEmailsInMailbox",
  );
};

export const queryMailboxesForEmail = (
  database: Database,
  emailId: string,
): Query<JmapEmailMailboxModel> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_email.queryMailboxesForEmail",
  );
};

export const queryEmailsInThread = (
  database: Database,
  threadId: string,
): Query<JmapEmailModel> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_email.queryEmailsInThread",
  );
};
