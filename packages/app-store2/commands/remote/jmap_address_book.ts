import type { AddressBook } from "@/client/contacts/types";

/** Remote JMAP address-book commands (Stalwart: `crates/jmap/src/addressbook/{get,set}`). Skeleton only — see `commands/remote/jmap_contact.ts`. */

export const createAddressBook = async (
  dbKey: string,
  addressBook: AddressBook,
): Promise<{ addressBook?: AddressBook; error?: unknown }> => {
  throw new Error(
    "Not implemented: commands/remote/jmap_address_book.createAddressBook",
  );
};

export const updateAddressBook = async (
  dbKey: string,
  addressBookId: string,
  addressBook: AddressBook,
): Promise<{ addressBook?: AddressBook; error?: unknown }> => {
  throw new Error(
    "Not implemented: commands/remote/jmap_address_book.updateAddressBook",
  );
};

export const deleteAddressBook = async (
  dbKey: string,
  addressBookId: string,
): Promise<{ error?: unknown }> => {
  throw new Error(
    "Not implemented: commands/remote/jmap_address_book.deleteAddressBook",
  );
};
