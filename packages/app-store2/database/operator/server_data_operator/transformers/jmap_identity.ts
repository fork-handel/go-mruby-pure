import type {Identity} from '@/client/mail/types';
import {MM_TABLES, OperationType} from '@/constants/database';
import type JmapIdentityModel from '@/database/models/jmap_identity';
import type {TransformerArgs} from '@/database/operator/base_data_operator';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers';

export type RawIdentity = Identity & {remote_id?: string};

const {IDENTITY} = MM_TABLES.SERVER;

export const transformIdentityRecord = ({action, database, value}: TransformerArgs<JmapIdentityModel, RawIdentity>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (record: JmapIdentityModel) => {
        record._raw.id = isCreateAction ? String(raw.id) : record!.id;
        record.remoteId = raw.remote_id ?? String(raw.id);
        record.name = raw.name ?? undefined;
        record.email = raw.email ?? '';
        record.replyTo = raw.replyTo ?? null;
        record.bcc = raw.bcc ?? null;
        record.textSignature = raw.textSignature ?? undefined;
        record.htmlSignature = raw.htmlSignature ?? undefined;
        record.mayDelete = raw.mayDelete ?? undefined;
        record.rawJson = JSON.stringify(raw);
        record.lastFetchedAt = Date.now();
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: IDENTITY,
        value,
        fieldsMapper,
    });
};
