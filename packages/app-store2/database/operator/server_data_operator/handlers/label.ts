import {MM_TABLES} from '@/constants/database';
import type VikunjaLabelModel from '@/database/models/label';
import type BaseDataOperator from '@/database/operator/base_data_operator';
import {type RawLabel, transformLabelRecord} from '@/database/operator/server_data_operator/transformers/label';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import {getUniqueRawsBy} from '@/database/operator/utils/general';

export interface LabelHandlerMix {
    handleLabels: ({labels, prepareRecordsOnly}: HandleLabelsArgs) => Promise<VikunjaLabelModel[]>;
}

export type HandleLabelsArgs = {
    labels?: RawLabel[];
    prepareRecordsOnly?: boolean;
};

const {LABEL} = MM_TABLES.SERVER;

const LabelHandler = <TBase extends Constructor<BaseDataOperator>>(superclass: TBase) =>
    class extends superclass {
        handleLabels = async ({labels, prepareRecordsOnly = true}: HandleLabelsArgs): Promise<VikunjaLabelModel[]> => {
            if (!labels?.length) {
                console.warn('An empty or undefined "labels" array has been passed to handleLabels');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: labels.map((item) => ({
                    ...item,
                    remote_id: item.id,
                    id: String(item.id),
                })),
                key: 'id',
            }) as unknown as RawLabel[];

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformLabelRecord,
                    createOrUpdateRawValues,
                    tableName: LABEL,
                    prepareRecordsOnly,
                },
                'handleLabels',
            ) as Promise<VikunjaLabelModel[]>;
        };
    };

export default LabelHandler;
