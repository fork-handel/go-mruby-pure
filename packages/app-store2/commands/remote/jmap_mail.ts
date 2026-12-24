import type {
  Email,
  EmailSubmission,
  Identity,
  Mailbox,
  Thread,
  VacationResponse,
} from "@/client/mail/types";

/**
 * Remote JMAP mail commands (Stalwart: `crates/jmap/src/mailbox|email|thread|identity|vacation_response`).
 * `dbKey` selects the DatabaseManager entry; the JMAP client is resolved from
 * `NetworkManager.getJmapClient(dbKey)`. Skeleton only.
 */

export const fetchMailboxes = async (
  dbKey: string,
  ids: string[] | null = null,
  fetchOnly = false,
): Promise<{ mailboxes?: Mailbox[]; error?: unknown }> => {
  throw new Error("Not implemented: commands/remote/jmap_mail.fetchMailboxes");
};

export const fetchMailbox = async (
  dbKey: string,
  mailboxId: string,
  fetchOnly = false,
): Promise<{ mailbox?: Mailbox; error?: unknown }> => {
  throw new Error("Not implemented: commands/remote/jmap_mail.fetchMailbox");
};

export const createMailbox = async (
  dbKey: string,
  mailbox: Mailbox,
): Promise<{ mailbox?: Mailbox; error?: unknown }> => {
  throw new Error("Not implemented: commands/remote/jmap_mail.createMailbox");
};

export const updateMailbox = async (
  dbKey: string,
  mailboxId: string,
  mailbox: Mailbox,
): Promise<{ mailbox?: Mailbox; error?: unknown }> => {
  throw new Error("Not implemented: commands/remote/jmap_mail.updateMailbox");
};

export const deleteMailbox = async (
  dbKey: string,
  mailboxId: string,
): Promise<{ error?: unknown }> => {
  throw new Error("Not implemented: commands/remote/jmap_mail.deleteMailbox");
};

export const fetchEmails = async (
  dbKey: string,
  filter?: Record<string, unknown>,
  sort?: Array<{ property: string; isAscending?: boolean }>,
  fetchOnly = false,
): Promise<{ emails?: Email[]; error?: unknown }> => {
  throw new Error("Not implemented: commands/remote/jmap_mail.fetchEmails");
};

export const fetchEmail = async (
  dbKey: string,
  emailId: string,
  fetchOnly = false,
): Promise<{ email?: Email; error?: unknown }> => {
  throw new Error("Not implemented: commands/remote/jmap_mail.fetchEmail");
};

export const createEmail = async (
  dbKey: string,
  email: Email,
): Promise<{ email?: Email; error?: unknown }> => {
  throw new Error("Not implemented: commands/remote/jmap_mail.createEmail");
};

export const updateEmail = async (
  dbKey: string,
  emailId: string,
  email: Email,
): Promise<{ email?: Email; error?: unknown }> => {
  throw new Error("Not implemented: commands/remote/jmap_mail.updateEmail");
};

export const deleteEmail = async (
  dbKey: string,
  emailId: string,
): Promise<{ error?: unknown }> => {
  throw new Error("Not implemented: commands/remote/jmap_mail.deleteEmail");
};

export const fetchThread = async (
  dbKey: string,
  threadId: string,
  fetchOnly = false,
): Promise<{ thread?: Thread; error?: unknown }> => {
  throw new Error("Not implemented: commands/remote/jmap_mail.fetchThread");
};

export const fetchIdentities = async (
  dbKey: string,
  fetchOnly = false,
): Promise<{ identities?: Identity[]; error?: unknown }> => {
  throw new Error("Not implemented: commands/remote/jmap_mail.fetchIdentities");
};

export const fetchVacationResponse = async (
  dbKey: string,
  fetchOnly = false,
): Promise<{ vacationResponse?: VacationResponse; error?: unknown }> => {
  throw new Error(
    "Not implemented: commands/remote/jmap_mail.fetchVacationResponse",
  );
};

export const updateVacationResponse = async (
  dbKey: string,
  vacationResponse: VacationResponse,
): Promise<{ vacationResponse?: VacationResponse; error?: unknown }> => {
  throw new Error(
    "Not implemented: commands/remote/jmap_mail.updateVacationResponse",
  );
};

export const submitEmail = async (
  dbKey: string,
  submission: EmailSubmission,
): Promise<{ submission?: EmailSubmission; error?: unknown }> => {
  throw new Error("Not implemented: commands/remote/jmap_mail.submitEmail");
};
