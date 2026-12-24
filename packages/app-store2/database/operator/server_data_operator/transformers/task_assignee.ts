import {MM_TABLES, OperationType} from '@/constants/database';
import type VikunjaTaskAssigneeModel from '@/database/models/task_assignee';
import type {TransformerArgs} from '@/database/operator/base_data_operator';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers';

export type RawTaskAssignee = {
    task_id: string;
    user_id: string;
    created?: string;
};

const {TASK_ASSIGNEE} = MM_TABLES.SERVER;

export const buildTaskAssigneeId = (taskId: string, userId: string) => `${taskId}-${userId}`;

export const transformTaskAssigneeRecord = ({
    action,
    database,
    value,
}: TransformerArgs<VikunjaTaskAssigneeModel, RawTaskAssignee>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (record: VikunjaTaskAssigneeModel) => {
        record._raw.id = isCreateAction ? buildTaskAssigneeId(String(raw.task_id), String(raw.user_id)) : record!.id;
        record.taskId = raw.task_id;
        record.userId = raw.user_id;
        record.created = raw.created;
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: TASK_ASSIGNEE,
        value,
        fieldsMapper,
    });
};
