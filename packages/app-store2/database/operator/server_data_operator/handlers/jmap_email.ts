import {MM_TABLES} from '@/constants/database';
import type JmapEmailModel from '@/database/models/jmap_email';
import type BaseDataOperator from '@/database/operator/base_data_operator';
import {type RawEmail, transformEmailRecord} from '@/database/operator/server_data_operator/transformers/jmap_email';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import {getUniqueRawsBy} from '@/database/operator/utils/general';

export interface JmapEmailHandlerMix {
    handleEmails: ({emails, prepareRecordsOnly}: HandleEmailsArgs) => Promise<JmapEmailModel[]>;
}

export type HandleEmailsArgs = {
    emails?: RawEmail[];
    prepareRecordsOnly?: boolean;
};

const {EMAIL} = MM_TABLES.SERVER;

const JmapEmailHandler = <TBase extends Constructor<BaseDataOperator>>(superclass: TBase) =>
    class extends superclass {
        handleEmails = async ({emails, prepareRecordsOnly = true}: HandleEmailsArgs): Promise<JmapEmailModel[]> => {
            if (!emails?.length) {
                console.warn('An empty or undefined "emails" array has been passed to handleEmails');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: emails.map((item) => ({
                    ...item,
                    remote_id: String(item.id),
                    id: String(item.id),
                })),
                key: 'id',
            }) as unknown as RawEmail[];

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformEmailRecord,
                    createOrUpdateRawValues,
                    tableName: EMAIL,
                    prepareRecordsOnly,
                },
                'handleEmails',
            ) as Promise<JmapEmailModel[]>;
        };
    };

export default JmapEmailHandler;
