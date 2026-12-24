import {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

import {MM_TABLES} from '@/constants/database';
import type JmapContactAddressBookModelInterface from '@/types/database/models/jmap_contact_address_book';

const {CONTACT_ADDRESS_BOOK, ADDRESS_BOOK, CONTACT} = MM_TABLES.SERVER;

/**
 * A JmapContactAddressBook row ('CONTACT_ADDRESS_BOOK'), shaped by Stalwart's JMAP models
 * (crates/jmap-proto/src/object + crates/calcard/src/jscontact).
 * Accessors read/write the raw record directly (no legacy decorators here).
 */
export default class JmapContactAddressBookModel extends Model implements JmapContactAddressBookModelInterface {
    static table = CONTACT_ADDRESS_BOOK;

    static associations: Associations = {
        [ADDRESS_BOOK]: {type: 'belongs_to', key: 'address_book_id'},
        [CONTACT]: {type: 'belongs_to', key: 'contact_id'},
    };

    private get raw() {
        return this._raw as unknown as Record<string, unknown>;
    }

    get contactId(): string {
        return this.raw.contact_id as string;
    }
    set contactId(value: string) {
        this._setRaw('contact_id', value as never);
    }
    get addressBookId(): string {
        return this.raw.address_book_id as string;
    }
    set addressBookId(value: string) {
        this._setRaw('address_book_id', value as never);
    }
}
