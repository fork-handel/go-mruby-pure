import {MM_TABLES} from '@/constants/database';
import type VikunjaTaskRelationModel from '@/database/models/task_relation';
import type BaseDataOperator from '@/database/operator/base_data_operator';
import {
    buildTaskRelationId,
    type RawTaskRelation,
    transformTaskRelationRecord,
} from '@/database/operator/server_data_operator/transformers/task_relation';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import {getUniqueRawsBy} from '@/database/operator/utils/general';

export interface TaskRelationHandlerMix {
    handleTaskRelations: ({items, prepareRecordsOnly}: HandleTaskRelationsArgs) => Promise<VikunjaTaskRelationModel[]>;
}

export type HandleTaskRelationsArgs = {
    items?: RawTaskRelation[];
    prepareRecordsOnly?: boolean;
};

const {TASK_RELATION} = MM_TABLES.SERVER;

const TaskRelationHandler = <TBase extends Constructor<BaseDataOperator>>(superclass: TBase) =>
    class extends superclass {
        handleTaskRelations = async ({
            items,
            prepareRecordsOnly = true,
        }: HandleTaskRelationsArgs): Promise<VikunjaTaskRelationModel[]> => {
            if (!items?.length) {
                console.warn('An empty or undefined "items" array has been passed to handleTaskRelations');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: items.map((item) => ({
                    ...item,
                    id: buildTaskRelationId(
                        String(item.task_id),
                        String(item.relation_kind),
                        String(item.other_task_id),
                    ),
                })),
                key: 'id',
            }) as unknown as RawTaskRelation[];

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformTaskRelationRecord,
                    createOrUpdateRawValues,
                    tableName: TASK_RELATION,
                    prepareRecordsOnly,
                },
                'handleTaskRelations',
            ) as Promise<VikunjaTaskRelationModel[]>;
        };
    };

export default TaskRelationHandler;
