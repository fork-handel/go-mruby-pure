import {MM_TABLES} from '@/constants/database';
import type JmapIdentityModel from '@/database/models/jmap_identity';
import type BaseDataOperator from '@/database/operator/base_data_operator';
import {
    type RawIdentity,
    transformIdentityRecord,
} from '@/database/operator/server_data_operator/transformers/jmap_identity';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import {getUniqueRawsBy} from '@/database/operator/utils/general';

export interface JmapIdentityHandlerMix {
    handleIdentities: ({identities, prepareRecordsOnly}: HandleIdentitiesArgs) => Promise<JmapIdentityModel[]>;
}

export type HandleIdentitiesArgs = {
    identities?: RawIdentity[];
    prepareRecordsOnly?: boolean;
};

const {IDENTITY} = MM_TABLES.SERVER;

const JmapIdentityHandler = <TBase extends Constructor<BaseDataOperator>>(superclass: TBase) =>
    class extends superclass {
        handleIdentities = async ({
            identities,
            prepareRecordsOnly = true,
        }: HandleIdentitiesArgs): Promise<JmapIdentityModel[]> => {
            if (!identities?.length) {
                console.warn('An empty or undefined "identities" array has been passed to handleIdentities');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: identities.map((item) => ({
                    ...item,
                    remote_id: String(item.id),
                    id: String(item.id),
                })),
                key: 'id',
            }) as unknown as RawIdentity[];

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformIdentityRecord,
                    createOrUpdateRawValues,
                    tableName: IDENTITY,
                    prepareRecordsOnly,
                },
                'handleIdentities',
            ) as Promise<JmapIdentityModel[]>;
        };
    };

export default JmapIdentityHandler;
