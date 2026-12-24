import type { Database, Model, Query } from "@nozbe/watermelondb";
import type { Observable } from "rxjs";

import type JmapContactAddressBookModel from "@/database/models/jmap_contact_address_book";
import type JmapContactModel from "@/database/models/jmap_contact";

/** Read side for JMAP contacts (Stalwart ContactCard/JSContact). Skeleton — see `queries/servers/sync_state.ts`. */

export const getContactById = async (
  database: Database,
  contactId: string,
): Promise<JmapContactModel | undefined> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_contact.getContactById",
  );
};

export const observeContact = (
  database: Database,
  contactId: string,
): Observable<JmapContactModel | undefined> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_contact.observeContact",
  );
};

export const queryAllContacts = (
  database: Database,
): Query<JmapContactModel> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_contact.queryAllContacts",
  );
};

export const observeContacts = (
  database: Database,
): Observable<JmapContactModel[]> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_contact.observeContacts",
  );
};

export const queryContactsInAddressBook = (
  database: Database,
  addressBookId: string,
): Query<JmapContactAddressBookModel> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_contact.queryContactsInAddressBook",
  );
};

export const queryAddressBooksForContact = (
  database: Database,
  contactId: string,
): Query<JmapContactAddressBookModel> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_contact.queryAddressBooksForContact",
  );
};

export const prepareDeleteContact = async (
  contact: JmapContactModel,
): Promise<Model[]> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_contact.prepareDeleteContact",
  );
};
