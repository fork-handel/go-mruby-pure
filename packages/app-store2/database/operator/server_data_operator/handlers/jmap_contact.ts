import {MM_TABLES} from '@/constants/database';
import type JmapContactModel from '@/database/models/jmap_contact';
import type BaseDataOperator from '@/database/operator/base_data_operator';
import {
    type RawContact,
    transformContactRecord,
} from '@/database/operator/server_data_operator/transformers/jmap_contact';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import {getUniqueRawsBy} from '@/database/operator/utils/general';

export interface JmapContactHandlerMix {
    handleContacts: ({contacts, prepareRecordsOnly}: HandleContactsArgs) => Promise<JmapContactModel[]>;
}

export type HandleContactsArgs = {
    contacts?: RawContact[];
    prepareRecordsOnly?: boolean;
};

const {CONTACT} = MM_TABLES.SERVER;

const JmapContactHandler = <TBase extends Constructor<BaseDataOperator>>(superclass: TBase) =>
    class extends superclass {
        handleContacts = async ({
            contacts,
            prepareRecordsOnly = true,
        }: HandleContactsArgs): Promise<JmapContactModel[]> => {
            if (!contacts?.length) {
                console.warn('An empty or undefined "contacts" array has been passed to handleContacts');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: contacts.map((contact) => ({
                    ...contact,
                    remote_id: String(contact.id),
                    id: String(contact.id),
                })),
                key: 'id',
            }) as unknown as RawContact[];

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformContactRecord,
                    createOrUpdateRawValues,
                    tableName: CONTACT,
                    prepareRecordsOnly,
                },
                'handleContacts',
            ) as Promise<JmapContactModel[]>;
        };
    };

export default JmapContactHandler;
