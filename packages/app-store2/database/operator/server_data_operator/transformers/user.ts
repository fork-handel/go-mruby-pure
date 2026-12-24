import type {User} from '@/client/tasks/types';
import {MM_TABLES, OperationType} from '@/constants/database';
import type VikunjaUserModel from '@/database/models/user';
import type {TransformerArgs} from '@/database/operator/base_data_operator';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers';

export type RawUser = User & {remote_id?: number};

const {USER} = MM_TABLES.SERVER;

export const transformUserRecord = ({action, database, value}: TransformerArgs<VikunjaUserModel, RawUser>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (record: VikunjaUserModel) => {
        record._raw.id = isCreateAction ? String(raw.id) : record!.id;
        record.remoteId = raw.remote_id ?? raw.id!;
        record.username = raw.username ?? '';
        record.name = raw.name;
        record.email = raw.email;
        record.botOwnerId = raw.bot_owner_id;
        record.botOwner = raw.bot_owner ?? null;
        record.created = raw.created;
        record.updated = raw.updated;
        record.rawJson = JSON.stringify(raw);
        record.lastFetchedAt = Date.now();
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: USER,
        value,
        fieldsMapper,
    });
};
