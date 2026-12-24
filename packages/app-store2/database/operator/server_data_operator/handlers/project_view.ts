import {MM_TABLES} from '@/constants/database';
import type VikunjaProjectViewModel from '@/database/models/project_view';
import type BaseDataOperator from '@/database/operator/base_data_operator';
import {
    type RawProjectView,
    transformProjectViewRecord,
} from '@/database/operator/server_data_operator/transformers/project_view';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import {getUniqueRawsBy} from '@/database/operator/utils/general';

export interface ProjectViewHandlerMix {
    handleProjectViews: ({views, prepareRecordsOnly}: HandleProjectViewsArgs) => Promise<VikunjaProjectViewModel[]>;
}

export type HandleProjectViewsArgs = {
    views?: RawProjectView[];
    prepareRecordsOnly?: boolean;
};

const {PROJECT_VIEW} = MM_TABLES.SERVER;

const ProjectViewHandler = <TBase extends Constructor<BaseDataOperator>>(superclass: TBase) =>
    class extends superclass {
        handleProjectViews = async ({
            views,
            prepareRecordsOnly = true,
        }: HandleProjectViewsArgs): Promise<VikunjaProjectViewModel[]> => {
            if (!views?.length) {
                console.warn('An empty or undefined "views" array has been passed to handleProjectViews');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: views.map((item) => ({
                    ...item,
                    remote_id: item.id,
                    id: String(item.id),
                })),
                key: 'id',
            }) as unknown as RawProjectView[];

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformProjectViewRecord,
                    createOrUpdateRawValues,
                    tableName: PROJECT_VIEW,
                    prepareRecordsOnly,
                },
                'handleProjectViews',
            ) as Promise<VikunjaProjectViewModel[]>;
        };
    };

export default ProjectViewHandler;
