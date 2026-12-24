import {MM_TABLES} from '@/constants/database';
import type JmapAddressBookModel from '@/database/models/jmap_address_book';
import type BaseDataOperator from '@/database/operator/base_data_operator';
import {
    type RawAddressBook,
    transformAddressBookRecord,
} from '@/database/operator/server_data_operator/transformers/jmap_address_book';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import {getUniqueRawsBy} from '@/database/operator/utils/general';

export interface JmapAddressBookHandlerMix {
    handleAddressBooks: ({addressBooks, prepareRecordsOnly}: HandleAddressBooksArgs) => Promise<JmapAddressBookModel[]>;
}

export type HandleAddressBooksArgs = {
    addressBooks?: RawAddressBook[];
    prepareRecordsOnly?: boolean;
};

const {ADDRESS_BOOK} = MM_TABLES.SERVER;

const JmapAddressBookHandler = <TBase extends Constructor<BaseDataOperator>>(superclass: TBase) =>
    class extends superclass {
        handleAddressBooks = async ({
            addressBooks,
            prepareRecordsOnly = true,
        }: HandleAddressBooksArgs): Promise<JmapAddressBookModel[]> => {
            if (!addressBooks?.length) {
                console.warn('An empty or undefined "addressBooks" array has been passed to handleAddressBooks');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: addressBooks.map((book) => ({
                    ...book,
                    remote_id: String(book.id),
                    id: String(book.id),
                })),
                key: 'id',
            }) as unknown as RawAddressBook[];

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformAddressBookRecord,
                    createOrUpdateRawValues,
                    tableName: ADDRESS_BOOK,
                    prepareRecordsOnly,
                },
                'handleAddressBooks',
            ) as Promise<JmapAddressBookModel[]>;
        };
    };

export default JmapAddressBookHandler;
