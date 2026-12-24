import type {AddressBook} from '@/client/contacts/types';
import {MM_TABLES, OperationType} from '@/constants/database';
import type JmapAddressBookModel from '@/database/models/jmap_address_book';
import type {TransformerArgs} from '@/database/operator/base_data_operator';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers';

export type RawAddressBook = AddressBook & {remote_id?: string};

const {ADDRESS_BOOK} = MM_TABLES.SERVER;

export const transformAddressBookRecord = ({
    action,
    database,
    value,
}: TransformerArgs<JmapAddressBookModel, RawAddressBook>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (book: JmapAddressBookModel) => {
        book._raw.id = isCreateAction ? String(raw.id) : record!.id;
        book.remoteId = raw.remote_id ?? String(raw.id);
        book.name = raw.name ?? '';
        book.description = raw.description ?? undefined;
        book.sortOrder = raw.sortOrder ?? undefined;
        book.isDefault = raw.isDefault ?? undefined;
        book.isSubscribed = raw.isSubscribed ?? undefined;
        book.shareWith = raw.shareWith ?? null;
        book.myRights = raw.myRights ?? null;
        book.rawJson = JSON.stringify(raw);
        book.lastFetchedAt = Date.now();
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: ADDRESS_BOOK,
        value,
        fieldsMapper,
    });
};
