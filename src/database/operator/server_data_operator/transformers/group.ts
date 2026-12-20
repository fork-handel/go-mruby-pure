import {OperationType} from '@/constants/database';
import {MM_TABLES} from '@/constants/database';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers/index';

import type {TransformerArgs} from '@/database/operator/base_data_operator';
import type GroupModel from '@/database/models/server/group';

export type RawGroup = Record<string, any>;

const {GROUP} = MM_TABLES.SERVER;

export const transformGroupRecord = ({action, database, value}: TransformerArgs<GroupModel, RawGroup>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (group: GroupModel) => {
        group._raw.id = isCreateAction ? (raw?.id ?? group.id) : record!.id;
        group.remoteId = raw.id ?? raw.remote_id ?? '';
        group.displayName = raw.displayName ?? raw.display_name;
        group.description = raw.description;
        group.groupTypes = raw.groupTypes ?? raw.group_types;
        group.members = raw.members;
        group.membersOdataBind = raw['members@odata.bind'] ?? raw.members_odata_bind;
        group.rawJson = JSON.stringify(raw);
        group.lastFetchedAt = Date.now();
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: GROUP,
        value,
        fieldsMapper,
    });
};
