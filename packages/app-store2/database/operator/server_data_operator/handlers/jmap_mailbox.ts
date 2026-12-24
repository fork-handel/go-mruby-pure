import {MM_TABLES} from '@/constants/database';
import type JmapMailboxModel from '@/database/models/jmap_mailbox';
import type BaseDataOperator from '@/database/operator/base_data_operator';
import {
    type RawMailbox,
    transformMailboxRecord,
} from '@/database/operator/server_data_operator/transformers/jmap_mailbox';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import {getUniqueRawsBy} from '@/database/operator/utils/general';

export interface JmapMailboxHandlerMix {
    handleMailboxes: ({mailboxes, prepareRecordsOnly}: HandleMailboxesArgs) => Promise<JmapMailboxModel[]>;
}

export type HandleMailboxesArgs = {
    mailboxes?: RawMailbox[];
    prepareRecordsOnly?: boolean;
};

const {MAILBOX} = MM_TABLES.SERVER;

const JmapMailboxHandler = <TBase extends Constructor<BaseDataOperator>>(superclass: TBase) =>
    class extends superclass {
        handleMailboxes = async ({
            mailboxes,
            prepareRecordsOnly = true,
        }: HandleMailboxesArgs): Promise<JmapMailboxModel[]> => {
            if (!mailboxes?.length) {
                console.warn('An empty or undefined "mailboxes" array has been passed to handleMailboxes');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: mailboxes.map((item) => ({
                    ...item,
                    remote_id: String(item.id),
                    id: String(item.id),
                })),
                key: 'id',
            }) as unknown as RawMailbox[];

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformMailboxRecord,
                    createOrUpdateRawValues,
                    tableName: MAILBOX,
                    prepareRecordsOnly,
                },
                'handleMailboxes',
            ) as Promise<JmapMailboxModel[]>;
        };
    };

export default JmapMailboxHandler;
