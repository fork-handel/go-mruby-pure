import {MM_TABLES, OperationType} from '@/constants/database';
import type JmapEmailMailboxModel from '@/database/models/jmap_email_mailbox';
import type {TransformerArgs} from '@/database/operator/base_data_operator';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers';

export type RawJmapEmailMailbox = {email_id: string; mailbox_id: string};

const {EMAIL_MAILBOX} = MM_TABLES.SERVER;

export const buildJmapEmailMailboxId = (emailId: string, mailboxId: string) => `${emailId}-${mailboxId}`;

export const transformJmapEmailMailboxRecord = ({
    action,
    database,
    value,
}: TransformerArgs<JmapEmailMailboxModel, RawJmapEmailMailbox>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (record: JmapEmailMailboxModel) => {
        record._raw.id = isCreateAction
            ? buildJmapEmailMailboxId(String(raw.email_id), String(raw.mailbox_id))
            : record!.id;
        record.emailId = raw.email_id;
        record.mailboxId = raw.mailbox_id;
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: EMAIL_MAILBOX,
        value,
        fieldsMapper,
    });
};
