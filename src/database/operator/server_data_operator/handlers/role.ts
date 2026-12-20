import {MM_TABLES} from '@/constants/database';
import {transformRoleRecord} from '@/database/operator/server_data_operator/transformers/role';
import {getUniqueRawsBy} from '@/database/operator/utils/general';
import {logWarning} from '@/utils/log';

import type ServerDataOperatorBase from '@/database/operator/server_data_operator/handlers';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import type RoleModel from '@/database/models/server/role';
import type {RawRole} from '@/database/operator/server_data_operator/transformers/role';

export interface RoleHandlerMix {
    handleRole: ({roles, prepareRecordsOnly}: HandleRoleArgs) => Promise<RoleModel[]>;
}

export type HandleRoleArgs = {
    roles?: RawRole[];
    prepareRecordsOnly?: boolean;
};

const {ROLE} = MM_TABLES.SERVER;

const RoleHandler = <TBase extends Constructor<ServerDataOperatorBase>>(superclass: TBase) =>
    class extends superclass {
        handleRole = async ({roles, prepareRecordsOnly = true}: HandleRoleArgs): Promise<RoleModel[]> => {
            if (!roles?.length) {
                logWarning('An empty or undefined "roles" array has been passed to the handleRole method');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({raws: roles, key: 'name'});

            return this.handleRecords(
                {
                    fieldName: 'name',
                    transformer: transformRoleRecord,
                    createOrUpdateRawValues,
                    tableName: ROLE,
                    prepareRecordsOnly,
                },
                'handleRole',
            ) as Promise<RoleModel[]>;
        };
    };

export default RoleHandler;
