import {MM_TABLES, OperationType} from '@/constants/database';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers/index';

import type {TransformerArgs} from '@/database/operator/base_data_operator';
import type RoleModel from '@/database/models/server/role';

export type RawRole = {id?: string; name: string; permissions: string[]};

const {ROLE} = MM_TABLES.SERVER;

export const transformRoleRecord = ({action, database, value}: TransformerArgs<RoleModel, RawRole>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (role: RoleModel) => {
        if (isCreateAction && raw.id) {
            role._raw.id = raw.id;
        }
        role.name = raw.name;
        role.permissions = raw.permissions ?? [];
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: ROLE,
        value,
        fieldsMapper,
    });
};
