import {MM_TABLES} from '@/constants/database';
import type VikunjaProjectModel from '@/database/models/project';
import type BaseDataOperator from '@/database/operator/base_data_operator';
import {type RawProject, transformProjectRecord} from '@/database/operator/server_data_operator/transformers/project';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import {getUniqueRawsBy} from '@/database/operator/utils/general';

export interface ProjectHandlerMix {
    handleProjects: ({projects, prepareRecordsOnly}: HandleProjectsArgs) => Promise<VikunjaProjectModel[]>;
}

export type HandleProjectsArgs = {
    projects?: RawProject[];
    prepareRecordsOnly?: boolean;
};

const {PROJECT} = MM_TABLES.SERVER;

const ProjectHandler = <TBase extends Constructor<BaseDataOperator>>(superclass: TBase) =>
    class extends superclass {
        handleProjects = async ({
            projects,
            prepareRecordsOnly = true,
        }: HandleProjectsArgs): Promise<VikunjaProjectModel[]> => {
            if (!projects?.length) {
                console.warn('An empty or undefined "projects" array has been passed to handleProjects');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: projects.map((item) => ({
                    ...item,
                    remote_id: item.id,
                    id: String(item.id),
                })),
                key: 'id',
            }) as unknown as RawProject[];

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformProjectRecord,
                    createOrUpdateRawValues,
                    tableName: PROJECT,
                    prepareRecordsOnly,
                },
                'handleProjects',
            ) as Promise<VikunjaProjectModel[]>;
        };
    };

export default ProjectHandler;
