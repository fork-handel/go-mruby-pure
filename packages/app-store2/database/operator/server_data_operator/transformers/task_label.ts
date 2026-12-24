import {MM_TABLES, OperationType} from '@/constants/database';
import type VikunjaTaskLabelModel from '@/database/models/task_label';
import type {TransformerArgs} from '@/database/operator/base_data_operator';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers';

export type RawTaskLabel = {
    task_id: string;
    label_id: string;
    created?: string;
};

const {TASK_LABEL} = MM_TABLES.SERVER;

export const buildTaskLabelId = (taskId: string, labelId: string) => `${taskId}-${labelId}`;

export const transformTaskLabelRecord = ({
    action,
    database,
    value,
}: TransformerArgs<VikunjaTaskLabelModel, RawTaskLabel>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (record: VikunjaTaskLabelModel) => {
        record._raw.id = isCreateAction ? buildTaskLabelId(String(raw.task_id), String(raw.label_id)) : record!.id;
        record.taskId = raw.task_id;
        record.labelId = raw.label_id;
        record.created = raw.created;
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: TASK_LABEL,
        value,
        fieldsMapper,
    });
};
