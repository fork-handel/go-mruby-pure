import type { AddressBook, JSContact } from "@/client/contacts/types";

/**
 * Remote JMAP contact commands (Stalwart: `crates/jmap/src/contact/{get,query,set,copy}`).
 * `dbKey` selects the DatabaseManager entry; the JMAP client is resolved from
 * `NetworkManager.getJmapClient(dbKey)`. Skeleton only.
 */

export const fetchAddressBooks = async (
  dbKey: string,
  ids: string[] | null = null,
  fetchOnly = false,
): Promise<{ addressBooks?: AddressBook[]; error?: unknown }> => {
  throw new Error(
    "Not implemented: commands/remote/jmap_contact.fetchAddressBooks",
  );
};

export const fetchContacts = async (
  dbKey: string,
  filter?: Record<string, unknown>,
  sort?: Array<{ property: string; isAscending?: boolean }>,
  fetchOnly = false,
): Promise<{ contacts?: JSContact[]; error?: unknown }> => {
  throw new Error(
    "Not implemented: commands/remote/jmap_contact.fetchContacts",
  );
};

export const fetchContact = async (
  dbKey: string,
  contactId: string,
  fetchOnly = false,
): Promise<{ contact?: JSContact; error?: unknown }> => {
  throw new Error("Not implemented: commands/remote/jmap_contact.fetchContact");
};

export const createContact = async (
  dbKey: string,
  contact: JSContact,
): Promise<{ contact?: JSContact; error?: unknown }> => {
  throw new Error(
    "Not implemented: commands/remote/jmap_contact.createContact",
  );
};

export const updateContact = async (
  dbKey: string,
  contactId: string,
  contact: JSContact,
): Promise<{ contact?: JSContact; error?: unknown }> => {
  throw new Error(
    "Not implemented: commands/remote/jmap_contact.updateContact",
  );
};

export const deleteContact = async (
  dbKey: string,
  contactId: string,
): Promise<{ error?: unknown }> => {
  throw new Error(
    "Not implemented: commands/remote/jmap_contact.deleteContact",
  );
};
