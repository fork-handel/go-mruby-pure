import type { Database, Model, Query } from "@nozbe/watermelondb";
import type { Observable } from "rxjs";

import type JmapAddressBookModel from "@/database/models/jmap_address_book";

/** Read side for JMAP address books. Skeleton — see `queries/servers/sync_state.ts`. */

export const getAddressBookById = async (
  database: Database,
  addressBookId: string,
): Promise<JmapAddressBookModel | undefined> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_address_book.getAddressBookById",
  );
};

export const observeAddressBook = (
  database: Database,
  addressBookId: string,
): Observable<JmapAddressBookModel | undefined> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_address_book.observeAddressBook",
  );
};

export const queryAllAddressBooks = (
  database: Database,
): Query<JmapAddressBookModel> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_address_book.queryAllAddressBooks",
  );
};

export const observeAddressBooks = (
  database: Database,
): Observable<JmapAddressBookModel[]> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_address_book.observeAddressBooks",
  );
};

export const prepareDeleteAddressBook = async (
  addressBook: JmapAddressBookModel,
): Promise<Model[]> => {
  throw new Error(
    "Not implemented: queries/servers/jmap_address_book.prepareDeleteAddressBook",
  );
};
