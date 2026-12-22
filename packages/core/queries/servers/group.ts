// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Database, Q} from '@nozbe/watermelondb';
import {of as of$} from 'rxjs';
import {switchMap} from 'rxjs/operators';

import type {Model} from '@nozbe/watermelondb';

import {MM_TABLES} from '@plaatfm/core/constants/database';
import {sanitizeLikeString} from '@plaatfm/core/helpers/database';

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import type GroupModel from '@plaatfm/core/database/models/server/group';
import type GroupMembershipModel from '@plaatfm/core/database/models/server/group_membership';

const {
    SERVER: {GROUP, GROUP_MEMBERSHIP},
} = MM_TABLES;

export const getGroupById = async (database: Database, id: string) => {
    try {
        return await database.get<GroupModel>(GROUP).find(id);
    } catch {
        return undefined;
    }
};

/**
 * Columns the group lists render from a group row. `Query.observe()` only
 * emits when the matching record SET changes (create/delete), not when a
 * matched record's fields change in place (rename) -- mattermost-mobile
 * uses `observeWithColumns` for exactly those lists, and so do we (see
 * RESOURCE_LIST_COLUMNS in resource.ts): without it a rename updated the
 * database but the open list kept showing the old name until remount.
 * `last_fetched_at` is excluded: it changes on every fetch.
 */
const GROUP_LIST_COLUMNS = ['display_name', 'description', 'group_types', 'members', 'members_odata_bind'];

export const observeGroup = (database: Database, id: string) => {
    return database
        .get<GroupModel>(GROUP)
        .query(Q.where('id', id), Q.take(1))
        .observe()
        .pipe(switchMap((result) => (result.length ? result[0].observe() : of$(undefined))));
};

export const queryGroupsByName = (database: Database, name: string) => {
    return database.get<GroupModel>(GROUP).query(Q.where('display_name', Q.like(`%${sanitizeLikeString(name)}%`)));
};

export const queryGroupsByNames = (database: Database, names: string[]) => {
    return database.get<GroupModel>(GROUP).query(Q.where('display_name', Q.oneOf(names)));
};

export const queryAllGroups = (database: Database) => {
    return database.get<GroupModel>(GROUP).query(Q.sortBy('display_name', Q.asc));
};

export const observeGroups = (database: Database) => {
    return queryAllGroups(database).observeWithColumns(GROUP_LIST_COLUMNS);
};

export const queryGroupMembershipForMember = (database: Database, userId: string) => {
    return database.get<GroupMembershipModel>(GROUP_MEMBERSHIP).query(Q.where('user_id', userId));
};

export const queryGroupMembershipForGroup = (database: Database, groupId: string) => {
    return database.get<GroupMembershipModel>(GROUP_MEMBERSHIP).query(Q.where('group_id', groupId));
};

export const deleteGroupMembershipById = (database: Database, id: string) => {
    return database.collections
        .get<GroupMembershipModel>(GROUP_MEMBERSHIP)
        .find(id)
        .then((model) => model.destroyPermanently());
};

export async function prepareGroups(
    operator: ServerDataOperator,
    groups: Record<string, any>[],
): Promise<GroupModel[]> {
    return operator.handleGroups({groups, prepareRecordsOnly: true});
}

export async function prepareDeleteGroup(group: GroupModel): Promise<Model[]> {
    try {
        const preparedModels: Model[] = [group.prepareDestroyPermanently()];

        const memberships = await group.groupMemberships.fetch().catch(() => []);
        for (const membership of memberships) {
            preparedModels.push(membership.prepareDestroyPermanently());
        }

        return preparedModels;
    } catch {
        return [];
    }
}

export async function prepareGroupMemberships(
    operator: ServerDataOperator,
    groupMemberships: Record<string, any>[],
): Promise<GroupMembershipModel[]> {
    return operator.handleGroupMemberships({groupMemberships, prepareRecordsOnly: true});
}
