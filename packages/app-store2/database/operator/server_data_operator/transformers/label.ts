import type {Label} from '@/client/tasks/types';
import {MM_TABLES, OperationType} from '@/constants/database';
import type VikunjaLabelModel from '@/database/models/label';
import type {TransformerArgs} from '@/database/operator/base_data_operator';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers';

export type RawLabel = Label & {remote_id?: number};

const {LABEL} = MM_TABLES.SERVER;

export const transformLabelRecord = ({action, database, value}: TransformerArgs<VikunjaLabelModel, RawLabel>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (record: VikunjaLabelModel) => {
        record._raw.id = isCreateAction ? String(raw.id) : record!.id;
        record.remoteId = raw.remote_id ?? raw.id!;
        record.title = raw.title ?? '';
        record.description = raw.description;
        record.hexColor = raw.hex_color;
        record.createdById = raw.created_by?.id;
        record.created = raw.created;
        record.updated = raw.updated;
        record.rawJson = JSON.stringify(raw);
        record.lastFetchedAt = Date.now();
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: LABEL,
        value,
        fieldsMapper,
    });
};
