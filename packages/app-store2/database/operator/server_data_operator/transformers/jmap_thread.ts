import type {Thread} from '@/client/mail/types';
import {MM_TABLES, OperationType} from '@/constants/database';
import type JmapThreadModel from '@/database/models/jmap_thread';
import type {TransformerArgs} from '@/database/operator/base_data_operator';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers';

export type RawThread = Thread & {remote_id?: string};

const {THREAD} = MM_TABLES.SERVER;

export const transformThreadRecord = ({action, database, value}: TransformerArgs<JmapThreadModel, RawThread>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (record: JmapThreadModel) => {
        record._raw.id = isCreateAction ? String(raw.id) : record!.id;
        record.remoteId = raw.remote_id ?? String(raw.id);
        record.emailIds = raw.emailIds ?? null;
        record.rawJson = JSON.stringify(raw);
        record.lastFetchedAt = Date.now();
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: THREAD,
        value,
        fieldsMapper,
    });
};
