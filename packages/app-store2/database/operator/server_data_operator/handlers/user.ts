import {MM_TABLES} from '@/constants/database';
import type VikunjaUserModel from '@/database/models/user';
import type BaseDataOperator from '@/database/operator/base_data_operator';
import {type RawUser, transformUserRecord} from '@/database/operator/server_data_operator/transformers/user';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import {getUniqueRawsBy} from '@/database/operator/utils/general';

export interface UserHandlerMix {
    handleUsers: ({users, prepareRecordsOnly}: HandleUsersArgs) => Promise<VikunjaUserModel[]>;
}

export type HandleUsersArgs = {
    users?: RawUser[];
    prepareRecordsOnly?: boolean;
};

const {USER} = MM_TABLES.SERVER;

const UserHandler = <TBase extends Constructor<BaseDataOperator>>(superclass: TBase) =>
    class extends superclass {
        handleUsers = async ({users, prepareRecordsOnly = true}: HandleUsersArgs): Promise<VikunjaUserModel[]> => {
            if (!users?.length) {
                console.warn('An empty or undefined "users" array has been passed to handleUsers');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({
                raws: users.map((item) => ({
                    ...item,
                    remote_id: item.id,
                    id: String(item.id),
                })),
                key: 'id',
            }) as unknown as RawUser[];

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformUserRecord,
                    createOrUpdateRawValues,
                    tableName: USER,
                    prepareRecordsOnly,
                },
                'handleUsers',
            ) as Promise<VikunjaUserModel[]>;
        };
    };

export default UserHandler;
