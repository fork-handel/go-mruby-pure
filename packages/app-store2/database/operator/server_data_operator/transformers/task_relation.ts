import {MM_TABLES, OperationType} from '@/constants/database';
import type VikunjaTaskRelationModel from '@/database/models/task_relation';
import type {TransformerArgs} from '@/database/operator/base_data_operator';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers';
import type {TaskRelation, User} from '@/client/tasks/types';

export type RawTaskRelation = {
    task_id: string;
    other_task_id: string;
    relation_kind: TaskRelation['relation_kind'];
    created?: string;
    created_by?: User | null;
};

const {TASK_RELATION} = MM_TABLES.SERVER;

export const buildTaskRelationId = (taskId: string, relationKind: string, otherTaskId: string) =>
    `${taskId}-${relationKind}-${otherTaskId}`;

export const transformTaskRelationRecord = ({
    action,
    database,
    value,
}: TransformerArgs<VikunjaTaskRelationModel, RawTaskRelation>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (record: VikunjaTaskRelationModel) => {
        record._raw.id = isCreateAction
            ? buildTaskRelationId(String(raw.task_id), String(raw.relation_kind ?? ''), String(raw.other_task_id))
            : record!.id;
        record.taskId = raw.task_id;
        record.otherTaskId = raw.other_task_id;
        record.relationKind = raw.relation_kind;
        record.created = raw.created;
        record.createdById = raw.created_by?.id;
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: TASK_RELATION,
        value,
        fieldsMapper,
    });
};
