import {MM_TABLES} from '@/constants/database';
import type JmapVacationResponseModel from '@/database/models/jmap_vacation_response';
import type BaseDataOperator from '@/database/operator/base_data_operator';
import {
    type RawVacationResponse,
    transformVacationResponseRecord,
} from '@/database/operator/server_data_operator/transformers/jmap_vacation_response';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import {getUniqueRawsBy} from '@/database/operator/utils/general';

export interface JmapVacationResponseHandlerMix {
    handleVacationResponse: ({
        vacationResponse,
        prepareRecordsOnly,
    }: HandleVacationResponseArgs) => Promise<JmapVacationResponseModel[]>;
}

export type HandleVacationResponseArgs = {
    vacationResponse?: RawVacationResponse[];
    prepareRecordsOnly?: boolean;
};

const {VACATION_RESPONSE} = MM_TABLES.SERVER;

const JmapVacationResponseHandler = <TBase extends Constructor<BaseDataOperator>>(superclass: TBase) =>
    class extends superclass {
        handleVacationResponse = async ({
            vacationResponse,
            prepareRecordsOnly = true,
        }: HandleVacationResponseArgs): Promise<JmapVacationResponseModel[]> => {
            if (!vacationResponse?.length) {
                console.warn(
                    'An empty or undefined "vacationResponse" array has been passed to handleVacationResponse',
                );
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: vacationResponse.map((item) => ({
                    ...item,
                    remote_id: String(item.id),
                    id: String(item.id),
                })),
                key: 'id',
            }) as unknown as RawVacationResponse[];

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformVacationResponseRecord,
                    createOrUpdateRawValues,
                    tableName: VACATION_RESPONSE,
                    prepareRecordsOnly,
                },
                'handleVacationResponse',
            ) as Promise<JmapVacationResponseModel[]>;
        };
    };

export default JmapVacationResponseHandler;
