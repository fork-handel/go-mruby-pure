import {MM_TABLES} from '@/constants/database';
import type VikunjaTaskAssigneeModel from '@/database/models/task_assignee';
import type BaseDataOperator from '@/database/operator/base_data_operator';
import {
    buildTaskAssigneeId,
    type RawTaskAssignee,
    transformTaskAssigneeRecord,
} from '@/database/operator/server_data_operator/transformers/task_assignee';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import {getUniqueRawsBy} from '@/database/operator/utils/general';

export interface TaskAssigneeHandlerMix {
    handleTaskAssignees: ({items, prepareRecordsOnly}: HandleTaskAssigneesArgs) => Promise<VikunjaTaskAssigneeModel[]>;
}

export type HandleTaskAssigneesArgs = {
    items?: RawTaskAssignee[];
    prepareRecordsOnly?: boolean;
};

const {TASK_ASSIGNEE} = MM_TABLES.SERVER;

const TaskAssigneeHandler = <TBase extends Constructor<BaseDataOperator>>(superclass: TBase) =>
    class extends superclass {
        handleTaskAssignees = async ({
            items,
            prepareRecordsOnly = true,
        }: HandleTaskAssigneesArgs): Promise<VikunjaTaskAssigneeModel[]> => {
            if (!items?.length) {
                console.warn('An empty or undefined "items" array has been passed to handleTaskAssignees');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: items.map((item) => ({
                    ...item,
                    id: buildTaskAssigneeId(String(item.task_id), String(item.user_id)),
                })),
                key: 'id',
            }) as unknown as RawTaskAssignee[];

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformTaskAssigneeRecord,
                    createOrUpdateRawValues,
                    tableName: TASK_ASSIGNEE,
                    prepareRecordsOnly,
                },
                'handleTaskAssignees',
            ) as Promise<VikunjaTaskAssigneeModel[]>;
        };
    };

export default TaskAssigneeHandler;
