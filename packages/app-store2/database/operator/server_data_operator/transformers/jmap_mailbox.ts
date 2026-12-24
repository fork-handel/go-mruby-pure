import type {Mailbox} from '@/client/mail/types';
import {MM_TABLES, OperationType} from '@/constants/database';
import type JmapMailboxModel from '@/database/models/jmap_mailbox';
import type {TransformerArgs} from '@/database/operator/base_data_operator';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers';

export type RawMailbox = Mailbox & {remote_id?: string};

const {MAILBOX} = MM_TABLES.SERVER;

export const transformMailboxRecord = ({action, database, value}: TransformerArgs<JmapMailboxModel, RawMailbox>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (record: JmapMailboxModel) => {
        record._raw.id = isCreateAction ? String(raw.id) : record!.id;
        record.remoteId = raw.remote_id ?? String(raw.id);
        record.name = raw.name ?? '';
        record.parentId = raw.parentId ?? undefined;
        record.role = raw.role ?? undefined;
        record.sortOrder = raw.sortOrder ?? undefined;
        record.totalEmails = raw.totalEmails ?? undefined;
        record.unreadEmails = raw.unreadEmails ?? undefined;
        record.totalThreads = raw.totalThreads ?? undefined;
        record.unreadThreads = raw.unreadThreads ?? undefined;
        record.isSubscribed = raw.isSubscribed ?? undefined;
        record.shareWith = raw.shareWith ?? null;
        record.myRights = raw.myRights ?? null;
        record.metadata = raw.metadata ?? null;
        record.privateMetadata = raw.privateMetadata ?? null;
        record.rawJson = JSON.stringify(raw);
        record.lastFetchedAt = Date.now();
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: MAILBOX,
        value,
        fieldsMapper,
    });
};
