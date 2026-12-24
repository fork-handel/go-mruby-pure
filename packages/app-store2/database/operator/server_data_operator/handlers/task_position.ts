import {MM_TABLES} from '@/constants/database';
import type VikunjaTaskPositionModel from '@/database/models/task_position';
import type BaseDataOperator from '@/database/operator/base_data_operator';
import {
    buildTaskPositionId,
    type RawTaskPosition,
    transformTaskPositionRecord,
} from '@/database/operator/server_data_operator/transformers/task_position';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import {getUniqueRawsBy} from '@/database/operator/utils/general';

export interface TaskPositionHandlerMix {
    handleTaskPositions: ({items, prepareRecordsOnly}: HandleTaskPositionsArgs) => Promise<VikunjaTaskPositionModel[]>;
}

export type HandleTaskPositionsArgs = {
    items?: RawTaskPosition[];
    prepareRecordsOnly?: boolean;
};

const {TASK_POSITION} = MM_TABLES.SERVER;

const TaskPositionHandler = <TBase extends Constructor<BaseDataOperator>>(superclass: TBase) =>
    class extends superclass {
        handleTaskPositions = async ({
            items,
            prepareRecordsOnly = true,
        }: HandleTaskPositionsArgs): Promise<VikunjaTaskPositionModel[]> => {
            if (!items?.length) {
                console.warn('An empty or undefined "items" array has been passed to handleTaskPositions');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: items.map((item) => ({
                    ...item,
                    id: buildTaskPositionId(String(item.task_id), String(item.project_view_id)),
                })),
                key: 'id',
            }) as unknown as RawTaskPosition[];

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformTaskPositionRecord,
                    createOrUpdateRawValues,
                    tableName: TASK_POSITION,
                    prepareRecordsOnly,
                },
                'handleTaskPositions',
            ) as Promise<VikunjaTaskPositionModel[]>;
        };
    };

export default TaskPositionHandler;
