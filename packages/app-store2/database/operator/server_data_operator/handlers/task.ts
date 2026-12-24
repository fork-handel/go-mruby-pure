import {MM_TABLES} from '@/constants/database';
import type VikunjaTaskModel from '@/database/models/task';
import type BaseDataOperator from '@/database/operator/base_data_operator';
import {type RawTask, transformTaskRecord} from '@/database/operator/server_data_operator/transformers/task';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import {getUniqueRawsBy} from '@/database/operator/utils/general';

export interface TaskHandlerMix {
    handleTasks: ({tasks, prepareRecordsOnly}: HandleTasksArgs) => Promise<VikunjaTaskModel[]>;
}

export type HandleTasksArgs = {
    tasks?: RawTask[];
    prepareRecordsOnly?: boolean;
};

const {TASK} = MM_TABLES.SERVER;

const TaskHandler = <TBase extends Constructor<BaseDataOperator>>(superclass: TBase) =>
    class extends superclass {
        handleTasks = async ({tasks, prepareRecordsOnly = true}: HandleTasksArgs): Promise<VikunjaTaskModel[]> => {
            if (!tasks?.length) {
                console.warn('An empty or undefined "tasks" array has been passed to handleTasks');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: tasks.map((item) => ({
                    ...item,
                    remote_id: item.id,
                    id: String(item.id),
                })),
                key: 'id',
            }) as unknown as RawTask[];

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformTaskRecord,
                    createOrUpdateRawValues,
                    tableName: TASK,
                    prepareRecordsOnly,
                },
                'handleTasks',
            ) as Promise<VikunjaTaskModel[]>;
        };
    };

export default TaskHandler;
