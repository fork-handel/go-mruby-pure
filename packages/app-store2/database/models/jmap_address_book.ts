import {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

import {MM_TABLES} from '@/constants/database';
import type {AddressBookRights} from '@/client/contacts/types';
import type JmapAddressBookModelInterface from '@/types/database/models/jmap_address_book';

const {ADDRESS_BOOK, CONTACT_ADDRESS_BOOK} = MM_TABLES.SERVER;

/**
 * A JmapAddressBook row ('ADDRESS_BOOK'), shaped by Stalwart's JMAP models
 * (crates/jmap-proto/src/object + crates/calcard/src/jscontact).
 * Accessors read/write the raw record directly (no legacy decorators here).
 */
export default class JmapAddressBookModel extends Model implements JmapAddressBookModelInterface {
    static table = ADDRESS_BOOK;

    static associations: Associations = {
        [CONTACT_ADDRESS_BOOK]: {type: 'has_many', foreignKey: 'address_book_id'},
    };

    private get raw() {
        return this._raw as unknown as Record<string, unknown>;
    }

    get remoteId(): string {
        return this.raw.remote_id as string;
    }
    set remoteId(value: string) {
        this._setRaw('remote_id', value as never);
    }
    get name(): string {
        return this.raw.name as string;
    }
    set name(value: string) {
        this._setRaw('name', value as never);
    }
    get description(): string | undefined {
        return this.raw.description as string | undefined;
    }
    set description(value: string | undefined) {
        this._setRaw('description', value as never);
    }
    get sortOrder(): number | undefined {
        return this.raw.sort_order as number | undefined;
    }
    set sortOrder(value: number | undefined) {
        this._setRaw('sort_order', value as never);
    }
    get isDefault(): boolean | undefined {
        return this.raw.is_default as boolean | undefined;
    }
    set isDefault(value: boolean | undefined) {
        this._setRaw('is_default', value as never);
    }
    get isSubscribed(): boolean | undefined {
        return this.raw.is_subscribed as boolean | undefined;
    }
    set isSubscribed(value: boolean | undefined) {
        this._setRaw('is_subscribed', value as never);
    }
    get shareWith(): Record<string, string[]> | null {
        try {
            const v = this.raw.share_with;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, string[]>);
        } catch {
            return null;
        }
    }
    set shareWith(value: Record<string, string[]> | null) {
        this._setRaw(
            'share_with',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get myRights(): AddressBookRights | null {
        try {
            const v = this.raw.my_rights;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, boolean>);
        } catch {
            return null;
        }
    }
    set myRights(value: AddressBookRights | null) {
        this._setRaw('my_rights', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get rawJson(): string {
        return this.raw.raw_json as string;
    }
    set rawJson(value: string) {
        this._setRaw('raw_json', value as never);
    }
    get lastFetchedAt(): number {
        return this.raw.last_fetched_at as number;
    }
    set lastFetchedAt(value: number) {
        this._setRaw('last_fetched_at', value as never);
    }
}
