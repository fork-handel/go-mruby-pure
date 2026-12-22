import {OperationType} from '@plaatfm/core/constants/database';
import {MM_TABLES} from '@plaatfm/core/constants/database';
import {prepareBaseRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/index';

import type {TransformerArgs} from '@plaatfm/core/database/operator/base_data_operator';
import type GroupMembershipModel from '@plaatfm/core/database/models/server/group_membership';

export type RawGroupMembership = Record<string, any>;

const {GROUP_MEMBERSHIP} = MM_TABLES.SERVER;

export const buildGroupMembershipId = (groupId: string, userId: string) => `${groupId}-${userId}`;

export const transformGroupMembershipRecord = ({
    action,
    database,
    value,
}: TransformerArgs<GroupMembershipModel, RawGroupMembership>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (membership: GroupMembershipModel) => {
        const groupId = raw.group_id ?? raw.groupId ?? '';
        const userId = raw.user_id ?? raw.userId ?? '';
        membership._raw.id = isCreateAction ? (raw?.id ?? buildGroupMembershipId(groupId, userId)) : record!.id;
        membership.groupId = groupId;
        membership.userId = userId;
        membership.role = raw.role;
        membership.rawJson = raw.raw_json ?? JSON.stringify(raw);
        membership.lastFetchedAt = Date.now();
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: GROUP_MEMBERSHIP,
        value,
        fieldsMapper,
    });
};
