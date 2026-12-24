import {MM_TABLES, OperationType} from '@/constants/database';
import type JmapContactAddressBookModel from '@/database/models/jmap_contact_address_book';
import type {TransformerArgs} from '@/database/operator/base_data_operator';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers';

export type RawContactAddressBook = {
    contact_id: string;
    address_book_id: string;
};

const {CONTACT_ADDRESS_BOOK} = MM_TABLES.SERVER;

export const buildContactAddressBookId = (contactId: string, addressBookId: string) => `${contactId}-${addressBookId}`;

export const transformContactAddressBookRecord = ({
    action,
    database,
    value,
}: TransformerArgs<JmapContactAddressBookModel, RawContactAddressBook>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (row: JmapContactAddressBookModel) => {
        row._raw.id = isCreateAction
            ? buildContactAddressBookId(String(raw.contact_id), String(raw.address_book_id))
            : record!.id;
        row.contactId = raw.contact_id;
        row.addressBookId = raw.address_book_id;
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: CONTACT_ADDRESS_BOOK,
        value,
        fieldsMapper,
    });
};
