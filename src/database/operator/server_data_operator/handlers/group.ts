// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MM_TABLES} from '@/constants/database';
import {buildGroupMembershipKey} from '@/database/operator/server_data_operator/comparators';
import {transformGroupRecord} from '@/database/operator/server_data_operator/transformers/group';
import {transformGroupMembershipRecord} from '@/database/operator/server_data_operator/transformers/group_membership';
import {getUniqueRawsBy} from '@/database/operator/utils/general';
import {logWarning} from '@/utils/log';

import type ServerDataOperatorBase from '@/database/operator/server_data_operator/handlers';
import type {Constructor} from '@/database/operator/server_data_operator/types';
import type GroupModel from '@/database/models/server/group';
import type GroupMembershipModel from '@/database/models/server/group_membership';

export interface GroupHandlerMix {
    handleGroups: ({groups, prepareRecordsOnly}: HandleGroupsArgs) => Promise<GroupModel[]>;
    handleGroupMemberships: ({
        groupMemberships,
        prepareRecordsOnly,
    }: HandleGroupMembershipsArgs) => Promise<GroupMembershipModel[]>;
}

export type HandleGroupMembershipsArgs = {
    groupMemberships?: Record<string, any>[];
    prepareRecordsOnly?: boolean;
};

export type HandleGroupsArgs = {
    groups?: Record<string, any>[];
    prepareRecordsOnly?: boolean;
};

const {GROUP, GROUP_MEMBERSHIP} = MM_TABLES.SERVER;

const GroupHandler = <TBase extends Constructor<ServerDataOperatorBase>>(superclass: TBase) =>
    class extends superclass {
        handleGroups = async ({groups, prepareRecordsOnly = true}: HandleGroupsArgs): Promise<GroupModel[]> => {
            if (!groups?.length) {
                logWarning('An empty or undefined "groups" array has been passed to the handleGroups method');
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({raws: groups, key: 'id'}).map((r) => ({
                ...r,
                id: r.id ?? r.remote_id,
            }));

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformGroupRecord,
                    createOrUpdateRawValues,
                    tableName: GROUP,
                    prepareRecordsOnly,
                },
                'handleGroups',
            ) as Promise<GroupModel[]>;
        };

        handleGroupMemberships = async ({
            groupMemberships,
            prepareRecordsOnly = true,
        }: HandleGroupMembershipsArgs): Promise<GroupMembershipModel[]> => {
            if (!groupMemberships?.length) {
                logWarning(
                    'An empty or undefined "groupMemberships" array has been passed to the handleGroupMemberships method',
                );
                return [];
            }

            const createOrUpdateRawValues = getUniqueRawsBy({raws: groupMemberships, key: 'id'} as any).map((r) => {
                const groupId = r.group_id ?? r.groupId ?? '';
                const userId = r.user_id ?? r.userId ?? '';
                return {
                    ...r,
                    id: r.id ?? buildGroupMembershipKey({group_id: groupId, user_id: userId}),
                    group_id: groupId,
                    user_id: userId,
                };
            });

            return this.handleRecords(
                {
                    fieldName: 'id',
                    transformer: transformGroupMembershipRecord,
                    createOrUpdateRawValues,
                    tableName: GROUP_MEMBERSHIP,
                    prepareRecordsOnly,
                },
                'handleGroupMemberships',
            ) as Promise<GroupMembershipModel[]>;
        };
    };

export default GroupHandler;
