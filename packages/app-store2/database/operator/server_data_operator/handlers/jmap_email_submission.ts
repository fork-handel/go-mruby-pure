import {MM_TABLES} from '@/constants/database';
import type JmapEmailSubmissionModel from '@/database/models/jmap_email_submission';
import type BaseDataOperator from '@/database/operator/base_data_operator';
import {
    type RawEmailSubmission,
    transformEmailSubmissionRecord,
} from '@/database/operator/server_data_operator/transformers/jmap_email_submission';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import {getUniqueRawsBy} from '@/database/operator/utils/general';

export interface JmapEmailSubmissionHandlerMix {
    handleEmailSubmissions: ({
        submissions,
        prepareRecordsOnly,
    }: HandleEmailSubmissionsArgs) => Promise<JmapEmailSubmissionModel[]>;
}

export type HandleEmailSubmissionsArgs = {
    submissions?: RawEmailSubmission[];
    prepareRecordsOnly?: boolean;
};

const {EMAIL_SUBMISSION} = MM_TABLES.SERVER;

const JmapEmailSubmissionHandler = <TBase extends Constructor<BaseDataOperator>>(superclass: TBase) =>
    class extends superclass {
        handleEmailSubmissions = async ({
            submissions,
            prepareRecordsOnly = true,
        }: HandleEmailSubmissionsArgs): Promise<JmapEmailSubmissionModel[]> => {
            if (!submissions?.length) {
                console.warn('An empty or undefined "submissions" array has been passed to handleEmailSubmissions');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: submissions.map((item) => ({
                    ...item,
                    remote_id: String(item.id),
                    id: String(item.id),
                })),
                key: 'id',
            }) as unknown as RawEmailSubmission[];

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformEmailSubmissionRecord,
                    createOrUpdateRawValues,
                    tableName: EMAIL_SUBMISSION,
                    prepareRecordsOnly,
                },
                'handleEmailSubmissions',
            ) as Promise<JmapEmailSubmissionModel[]>;
        };
    };

export default JmapEmailSubmissionHandler;
