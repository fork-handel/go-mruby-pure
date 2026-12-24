import type {AddressBook, JmapId, JSContact} from './types';

export type {AddressBook, JSContact} from './types';
export type * from './types';

/**
 * The JMAP contacts client surface (Stalwart `crates/jmap/src/addressbook|contact`:
 * AddressBook/get, ContactCard/get|query|set|copy). Implementations land with the
 * session wiring; commands resolve an instance via `NetworkManager.getJmapClient(dbKey)`.
 */
export interface JmapApi {
    getAddressBooks: (ids: JmapId[] | null) => Promise<{list: AddressBook[]}>;
    queryContacts: (
        filter?: Record<string, unknown>,
        sort?: Array<{property: string; isAscending?: boolean}>,
    ) => Promise<{ids: JmapId[]}>;
    getContacts: (ids: JmapId[]) => Promise<{list: JSContact[]}>;
    setContacts: (args: {
        create?: Record<string, JSContact>;
        update?: Record<string, JSContact>;
        destroy?: JmapId[];
    }) => Promise<unknown>;
    setAddressBooks: (args: {
        create?: Record<string, AddressBook>;
        update?: Record<string, AddressBook>;
        destroy?: JmapId[];
    }) => Promise<unknown>;
}

const notImplemented = (name: string) => async (): Promise<never> => {
    throw new Error(`Not implemented: client/contacts/jmap.${name}`);
};

export function jmapContacts(_session: {token: string; url: string}): JmapApi {
    return {
        getAddressBooks: notImplemented('getAddressBooks'),
        queryContacts: notImplemented('queryContacts'),
        getContacts: notImplemented('getContacts'),
        setContacts: notImplemented('setContacts'),
        setAddressBooks: notImplemented('setAddressBooks'),
    };
}

export type JmapContactsApi = JmapApi;
