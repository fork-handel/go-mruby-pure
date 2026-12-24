import {MM_TABLES} from '@/constants/database';
import type JmapContactAddressBookModel from '@/database/models/jmap_contact_address_book';
import type BaseDataOperator from '@/database/operator/base_data_operator';
import {
    buildContactAddressBookId,
    type RawContactAddressBook,
    transformContactAddressBookRecord,
} from '@/database/operator/server_data_operator/transformers/jmap_contact_address_book';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import {getUniqueRawsBy} from '@/database/operator/utils/general';

export interface JmapContactAddressBookHandlerMix {
    handleContactAddressBooks: ({
        items,
        prepareRecordsOnly,
    }: HandleContactAddressBooksArgs) => Promise<JmapContactAddressBookModel[]>;
}

export type HandleContactAddressBooksArgs = {
    items?: RawContactAddressBook[];
    prepareRecordsOnly?: boolean;
};

const {CONTACT_ADDRESS_BOOK} = MM_TABLES.SERVER;

const JmapContactAddressBookHandler = <TBase extends Constructor<BaseDataOperator>>(superclass: TBase) =>
    class extends superclass {
        handleContactAddressBooks = async ({
            items,
            prepareRecordsOnly = true,
        }: HandleContactAddressBooksArgs): Promise<JmapContactAddressBookModel[]> => {
            if (!items?.length) {
                console.warn('An empty or undefined "items" array has been passed to handleContactAddressBooks');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: items.map((item) => ({
                    ...item,
                    id: buildContactAddressBookId(String(item.contact_id), String(item.address_book_id)),
                })),
                key: 'id',
            }) as unknown as RawContactAddressBook[];

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformContactAddressBookRecord,
                    createOrUpdateRawValues,
                    tableName: CONTACT_ADDRESS_BOOK,
                    prepareRecordsOnly,
                },
                'handleContactAddressBooks',
            ) as Promise<JmapContactAddressBookModel[]>;
        };
    };

export default JmapContactAddressBookHandler;
