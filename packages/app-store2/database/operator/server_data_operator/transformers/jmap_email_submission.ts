import type {EmailSubmission} from '@/client/mail/types';
import {MM_TABLES, OperationType} from '@/constants/database';
import type JmapEmailSubmissionModel from '@/database/models/jmap_email_submission';
import type {TransformerArgs} from '@/database/operator/base_data_operator';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers';

export type RawEmailSubmission = EmailSubmission & {remote_id?: string};

const {EMAIL_SUBMISSION} = MM_TABLES.SERVER;

export const transformEmailSubmissionRecord = ({
    action,
    database,
    value,
}: TransformerArgs<JmapEmailSubmissionModel, RawEmailSubmission>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (record: JmapEmailSubmissionModel) => {
        record._raw.id = isCreateAction ? String(raw.id) : record!.id;
        record.remoteId = raw.remote_id ?? String(raw.id);
        record.identityId = raw.identityId ?? undefined;
        record.threadId = raw.threadId ?? undefined;
        record.emailId = raw.emailId ?? undefined;
        record.sendAt = raw.sendAt ?? undefined;
        record.undoStatus = raw.undoStatus ?? undefined;
        record.delivered = raw.delivered ?? undefined;
        record.displayed = raw.displayed ?? undefined;
        record.envelope = raw.envelope ?? null;
        record.mailFrom = raw.mailFrom ?? null;
        record.rcptTo = raw.rcptTo ?? null;
        record.parameters = raw.parameters ?? null;
        record.deliveryStatus = raw.deliveryStatus ?? null;
        record.dsnBlobIds = raw.dsnBlobIds ?? null;
        record.mdnBlobIds = raw.mdnBlobIds ?? null;
        record.rawJson = JSON.stringify(raw);
        record.lastFetchedAt = Date.now();
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: EMAIL_SUBMISSION,
        value,
        fieldsMapper,
    });
};
