import {MM_TABLES} from '@/constants/database';
import type VikunjaTaskLabelModel from '@/database/models/task_label';
import type BaseDataOperator from '@/database/operator/base_data_operator';
import {
    buildTaskLabelId,
    type RawTaskLabel,
    transformTaskLabelRecord,
} from '@/database/operator/server_data_operator/transformers/task_label';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import {getUniqueRawsBy} from '@/database/operator/utils/general';

export interface TaskLabelHandlerMix {
    handleTaskLabels: ({items, prepareRecordsOnly}: HandleTaskLabelsArgs) => Promise<VikunjaTaskLabelModel[]>;
}

export type HandleTaskLabelsArgs = {
    items?: RawTaskLabel[];
    prepareRecordsOnly?: boolean;
};

const {TASK_LABEL} = MM_TABLES.SERVER;

const TaskLabelHandler = <TBase extends Constructor<BaseDataOperator>>(superclass: TBase) =>
    class extends superclass {
        handleTaskLabels = async ({
            items,
            prepareRecordsOnly = true,
        }: HandleTaskLabelsArgs): Promise<VikunjaTaskLabelModel[]> => {
            if (!items?.length) {
                console.warn('An empty or undefined "items" array has been passed to handleTaskLabels');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: items.map((item) => ({
                    ...item,
                    id: buildTaskLabelId(String(item.task_id), String(item.label_id)),
                })),
                key: 'id',
            }) as unknown as RawTaskLabel[];

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformTaskLabelRecord,
                    createOrUpdateRawValues,
                    tableName: TASK_LABEL,
                    prepareRecordsOnly,
                },
                'handleTaskLabels',
            ) as Promise<VikunjaTaskLabelModel[]>;
        };
    };

export default TaskLabelHandler;
