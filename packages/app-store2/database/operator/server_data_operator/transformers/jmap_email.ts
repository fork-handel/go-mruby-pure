import type {Email} from '@/client/mail/types';
import {MM_TABLES, OperationType} from '@/constants/database';
import type JmapEmailModel from '@/database/models/jmap_email';
import type {TransformerArgs} from '@/database/operator/base_data_operator';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers';

export type RawEmail = Email & {remote_id?: string};

const {EMAIL} = MM_TABLES.SERVER;

export const transformEmailRecord = ({action, database, value}: TransformerArgs<JmapEmailModel, RawEmail>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (record: JmapEmailModel) => {
        record._raw.id = isCreateAction ? String(raw.id) : record!.id;
        record.remoteId = raw.remote_id ?? String(raw.id);
        record.threadId = raw.threadId ?? undefined;
        record.blobId = raw.blobId ?? undefined;
        record.size = raw.size ?? undefined;
        record.receivedAt = raw.receivedAt ?? undefined;
        record.sentAt = raw.sentAt ?? undefined;
        record.subject = raw.subject ?? undefined;
        record.preview = raw.preview ?? undefined;
        record.hasAttachment = raw.hasAttachment ?? undefined;
        record.messageId = raw.messageId ?? null;
        record.inReplyTo = raw.inReplyTo ?? null;
        record.references = raw.references ?? null;
        record.keywords = raw.keywords ?? null;
        record.mailboxIds = raw.mailboxIds ?? null;
        record.sender = raw.sender ?? null;
        record.from = raw.from ?? null;
        record.to = raw.to ?? null;
        record.cc = raw.cc ?? null;
        record.bcc = raw.bcc ?? null;
        record.replyTo = raw.replyTo ?? null;
        record.textBody = raw.textBody ?? null;
        record.htmlBody = raw.htmlBody ?? null;
        record.attachments = raw.attachments ?? null;
        record.headers = raw.headers ?? null;
        record.bodyValues = raw.bodyValues ?? null;
        record.metadata = raw.metadata ?? null;
        record.privateMetadata = raw.privateMetadata ?? null;
        record.rawJson = JSON.stringify(raw);
        record.lastFetchedAt = Date.now();
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: EMAIL,
        value,
        fieldsMapper,
    });
};
