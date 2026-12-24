import {MM_TABLES} from '@/constants/database';
import type JmapEmailMailboxModel from '@/database/models/jmap_email_mailbox';
import type BaseDataOperator from '@/database/operator/base_data_operator';
import {
    buildJmapEmailMailboxId,
    type RawJmapEmailMailbox,
    transformJmapEmailMailboxRecord,
} from '@/database/operator/server_data_operator/transformers/jmap_email_mailbox';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import {getUniqueRawsBy} from '@/database/operator/utils/general';

export interface JmapEmailMailboxHandlerMix {
    handleEmailMailboxs: ({items, prepareRecordsOnly}: HandleEmailMailboxsArgs) => Promise<JmapEmailMailboxModel[]>;
}

export type HandleEmailMailboxsArgs = {
    items?: RawJmapEmailMailbox[];
    prepareRecordsOnly?: boolean;
};

const {EMAIL_MAILBOX} = MM_TABLES.SERVER;

const JmapEmailMailboxHandler = <TBase extends Constructor<BaseDataOperator>>(superclass: TBase) =>
    class extends superclass {
        handleEmailMailboxs = async ({
            items,
            prepareRecordsOnly = true,
        }: HandleEmailMailboxsArgs): Promise<JmapEmailMailboxModel[]> => {
            if (!items?.length) {
                console.warn('An empty or undefined "items" array has been passed to handleEmailMailboxs');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: items.map((item) => ({
                    ...item,
                    id: buildJmapEmailMailboxId(String(item.email_id), String(item.mailbox_id)),
                })),
                key: 'id',
            }) as unknown as RawJmapEmailMailbox[];

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformJmapEmailMailboxRecord,
                    createOrUpdateRawValues,
                    tableName: EMAIL_MAILBOX,
                    prepareRecordsOnly,
                },
                'handleEmailMailboxs',
            ) as Promise<JmapEmailMailboxModel[]>;
        };
    };

export default JmapEmailMailboxHandler;
