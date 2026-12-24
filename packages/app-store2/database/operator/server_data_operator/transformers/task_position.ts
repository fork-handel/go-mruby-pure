import {MM_TABLES, OperationType} from '@/constants/database';
import type VikunjaTaskPositionModel from '@/database/models/task_position';
import type {TransformerArgs} from '@/database/operator/base_data_operator';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers';

export type RawTaskPosition = {
    task_id: string;
    project_view_id: string;
    position: number;
};

const {TASK_POSITION} = MM_TABLES.SERVER;

export const buildTaskPositionId = (taskId: string, projectViewId: string) => `${taskId}-${projectViewId}`;

export const transformTaskPositionRecord = ({
    action,
    database,
    value,
}: TransformerArgs<VikunjaTaskPositionModel, RawTaskPosition>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (record: VikunjaTaskPositionModel) => {
        record._raw.id = isCreateAction
            ? buildTaskPositionId(String(raw.task_id), String(raw.project_view_id))
            : record!.id;
        record.taskId = raw.task_id;
        record.projectViewId = raw.project_view_id;
        record.position = raw.position;
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: TASK_POSITION,
        value,
        fieldsMapper,
    });
};
