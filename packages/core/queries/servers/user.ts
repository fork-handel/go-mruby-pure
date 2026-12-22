// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Database, Q} from '@nozbe/watermelondb';
import {combineLatest, of as of$} from 'rxjs';
import {distinctUntilChanged, map, switchMap} from 'rxjs/operators';

import {MM_TABLES} from '@plaatfm/core/constants/database';
import {sanitizeLikeString} from '@plaatfm/core/helpers/database';

import {prepareDeleteDrive} from '@plaatfm/core/queries/servers/drive';
import {queryGroupMembershipForGroup} from '@plaatfm/core/queries/servers/group';
import {getCurrentUserId, observeCurrentUserId} from '@plaatfm/core/queries/servers/system';

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import type GroupMembershipModel from '@plaatfm/core/database/models/server/group_membership';
import type UserModel from '@plaatfm/core/database/models/server/user';
import type {Model} from '@nozbe/watermelondb';

const {
    SERVER: {GROUP_MEMBERSHIP, USER},
} = MM_TABLES;

export const getUserById = async (database: Database, userId: string) => {
    try {
        const userRecord = await database.get<UserModel>(USER).find(userId);
        return userRecord;
    } catch {
        return undefined;
    }
};

export const prepareDeleteUser = async (user: UserModel): Promise<Model[]> => {
    try {
        const preparedModels: Model[] = [user.prepareDestroyPermanently()];

        const memberships = await user.groupMemberships.fetch().catch(() => []);
        for (const membership of memberships) {
            preparedModels.push(membership.prepareDestroyPermanently());
        }

        const preferences = await user.preferences.fetch().catch(() => []);
        for (const preference of preferences) {
            preparedModels.push(preference.prepareDestroyPermanently());
        }

        const ownedDrives = await user.ownedDrives.fetch().catch(() => []);
        for (const drive of ownedDrives) {
            preparedModels.push(...(await prepareDeleteDrive(drive)));
        }

        return preparedModels;
    } catch {
        return [];
    }
};

export const observeUser = (database: Database, userId: string) => {
    return database
        .get<UserModel>(USER)
        .query(Q.where('id', userId), Q.take(1))
        .observe()
        .pipe(switchMap((result) => (result.length ? result[0].observe() : of$(undefined))));
};

export const getCurrentUser = async (database: Database) => {
    // One-shot fetch: observeCurrentUserId never completes, so toPromise() on
    // it would hang forever.
    const currentUserId = await getCurrentUserId(database);
    if (currentUserId) {
        return getUserById(database, currentUserId);
    }
    return undefined;
};

export const observeCurrentUser = (database: Database) => {
    return observeCurrentUserId(database).pipe(switchMap((id) => observeUser(database, id)));
};

export const queryAllUsers = (database: Database) => {
    return database.get<UserModel>(USER).query();
};

/**
 * Columns the user lists render from a user row (see GROUP_LIST_COLUMNS in
 * group.ts): plain `Query.observe()` would not emit when a user's fields
 * change in place (rename, disable, role change).
 */
const USER_LIST_COLUMNS = [
    'display_name',
    'given_name',
    'surname',
    'mail',
    'on_premises_sam_account_name',
    'user_type',
    'account_enabled',
    'preferred_language',
    'app_role_assignments',
    'roles',
    'drives',
    'drive',
    'identities',
    'member_of',
    'password_profile',
    'sign_in_activity',
];

export const observeAllUsers = (database: Database) => {
    return queryAllUsers(database).observeWithColumns(USER_LIST_COLUMNS);
};

export const queryUsersById = (database: Database, userIds: string[]) => {
    return database.get<UserModel>(USER).query(Q.where('id', Q.oneOf(userIds)));
};

export const queryUsersByUsername = (database: Database, usernames: string[]) => {
    return database.get<UserModel>(USER).query(Q.where('on_premises_sam_account_name', Q.oneOf(usernames)));
};

export async function prepareUsers(operator: ServerDataOperator, users: Record<string, any>[]): Promise<UserModel[]> {
    return operator.handleUsers({users, prepareRecordsOnly: true});
}

export const queryUsersLike = (database: Database, likeUsername: string) => {
    return database
        .get<UserModel>(USER)
        .query(Q.where('display_name', Q.like(`%${sanitizeLikeString(likeUsername)}%`)));
};

/**
 * The users who belong to a group: membership rows joined against the user
 * table in one observable. `fetchGroupMembers` syncs both tables; screens
 * observe this instead of copying the fetch's member list into state
 * (mattermost's joined-observer shape, e.g. `observeChannelMembers`).
 */
export const observeGroupMembers = (database: Database, groupId: string) => {
    return combineLatest([
        queryGroupMembershipForGroup(database, groupId).observeWithColumns(['user_id']),
        observeAllUsers(database),
    ]).pipe(
        map(([memberships, users]) => {
            const memberIds = new Set(memberships.map((m) => m.userId));
            return users.filter((u) => memberIds.has(u.id));
        }),
    );
};

export const observeUserIsGroupMember = (database: Database, userId: string, groupId: string) => {
    const id = `${groupId}-${userId}`;
    return database
        .get<GroupMembershipModel>(GROUP_MEMBERSHIP)
        .query(Q.where('id', Q.eq(id)))
        .observe()
        .pipe(
            switchMap((gm) => of$(gm.length > 0)),
            distinctUntilChanged(),
        );
};
