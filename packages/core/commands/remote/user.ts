// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {setCurrentUserId} from '@plaatfm/core/commands/local/system';
import DatabaseManager from '@plaatfm/core/database/manager';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getUserById, prepareDeleteUser, queryAllUsers} from '@plaatfm/core/queries/servers/user';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

import type {Model} from '@nozbe/watermelondb';

export type MyUserRequest = {
    user?: Record<string, any>;
    error?: unknown;
};

export const fetchMe = async (serverUrl: string, fetchOnly = false): Promise<MyUserRequest> => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const user = await client.getMe();
        if (!fetchOnly && user) {
            await operator.handleUsers({users: [user as unknown as Record<string, any>], prepareRecordsOnly: false});
            // mattermost's fetchMe writes the current user id into the System table;
            // every `observeCurrentUser` connector reads it.
            if (user.id) {
                await setCurrentUserId(serverUrl, user.id);
            }
        }
        return {user: user as unknown as Record<string, any>};
    } catch (error) {
        logDebug('error on fetchMe', getFullErrorMessage(error));
        return {error};
    }
};

export const fetchUsers = async (serverUrl: string, search?: string, fetchOnly = false) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator, database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const users = await client.listUsers(search);
        if (!fetchOnly) {
            const models: Model[] = [];
            if (users.length) {
                models.push(
                    ...(await operator.handleUsers({
                        users: users as unknown as Record<string, any>[],
                        prepareRecordsOnly: true,
                    })),
                );
            }
            // A search-filtered list is not authoritative; only prune on a full list.
            if (!search) {
                const serverIds = new Set(users.map((u) => u.id));
                for (const record of await queryAllUsers(database).fetch()) {
                    if (!serverIds.has(record.id)) {
                        models.push(...(await prepareDeleteUser(record)));
                    }
                }
            }
            if (models.length) {
                await operator.batchRecords(models, 'fetchUsers');
            }
        }
        return {users};
    } catch (error) {
        logDebug('error on fetchUsers', getFullErrorMessage(error));
        return {error};
    }
};

export const fetchUserById = async (serverUrl: string, userId: string, fetchOnly = false) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const user = await client.getUser(userId);
        if (!fetchOnly && user) {
            await operator.handleUsers({users: [user as unknown as Record<string, any>], prepareRecordsOnly: false});
        }
        return {user};
    } catch (error) {
        logDebug('error on fetchUserById', getFullErrorMessage(error));
        return {error};
    }
};

/**
 * Lookup by samAccountName for validation (exists-checks in admin forms).
 * The `fetchOnly=true` stays inside the action layer — mattermost's
 * lookups (`fetchChannelByName(…, true)`) are called by remote actions,
 * never by screens; the screen calls this semantic fetcher with no
 * fetchOnly argument and the result is never synced to the database.
 */
export const fetchUserByUsername = async (serverUrl: string, username: string) => {
    return fetchUserById(serverUrl, username, true);
};

/**
 * Transient server search for the share invite form. Results are a search
 * snapshot, not a synced collection: the underlying fetchUsers runs
 * fetchOnly internally and nothing is written to or pruned from the
 * User table (a search-filtered list is not authoritative).
 */
export const searchUsers = async (serverUrl: string, term: string) => {
    return fetchUsers(serverUrl, term, true);
};

export const createUser = async (
    serverUrl: string,
    data: {onPremisesSamAccountName: string; displayName: string; mail: string; passwordProfile: {password: string}},
) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const user = await client.createUser(data);
        if (user) {
            await operator.handleUsers({users: [user as unknown as Record<string, any>], prepareRecordsOnly: false});
        }
        return {user};
    } catch (error) {
        logDebug('error on createUser', getFullErrorMessage(error));
        return {error};
    }
};

export const updateUser = async (serverUrl: string, userId: string, patch: Record<string, any>) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const user = await client.updateUser(userId, patch);
        if (user) {
            await operator.handleUsers({users: [user as unknown as Record<string, any>], prepareRecordsOnly: false});
        }
        return {user};
    } catch (error) {
        logDebug('error on updateUser', getFullErrorMessage(error));
        return {error};
    }
};

export const deleteUser = async (serverUrl: string, userId: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {database, operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        await client.deleteUser(userId);
        const user = await getUserById(database, userId);
        if (user) {
            await operator.batchRecords(await prepareDeleteUser(user), 'deleteUser');
        }
        return {user};
    } catch (error) {
        logDebug('error on deleteUser', getFullErrorMessage(error));
        return {error};
    }
};

export const addUserToGroup = async (serverUrl: string, groupId: string, userId: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        await client.addGroupMember(groupId, userId);
        await operator.handleGroupMemberships({
            groupMemberships: [{group_id: groupId, user_id: userId}],
            prepareRecordsOnly: false,
        });
        return {member: {group_id: groupId, user_id: userId}};
    } catch (error) {
        logDebug('error on addUserToGroup', getFullErrorMessage(error));
        return {error};
    }
};

export const removeUserFromGroup = async (serverUrl: string, groupId: string, userId: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        await client.removeGroupMember(groupId, userId);
        const id = `${groupId}-${userId}`;
        const membership = await database
            .get('GroupMembership')
            .find(id)
            .catch(() => undefined);
        if (membership) {
            await database.write(async () => {
                await (membership as Model).destroyPermanently();
            });
        }
        return {membership: {id}};
    } catch (error) {
        logDebug('error on removeUserFromGroup', getFullErrorMessage(error));
        return {error};
    }
};

export const updateMe = async (serverUrl: string, data: Record<string, unknown>) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const user = await client.updateMe(data);
        if (user) {
            await operator.handleUsers({users: [user as unknown as Record<string, any>], prepareRecordsOnly: false});
        }
        return {user};
    } catch (error) {
        logDebug('error on updateMe', getFullErrorMessage(error));
        return {error};
    }
};

export const changeOwnPassword = async (serverUrl: string, currentPassword: string, newPassword: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        await client.changeOwnPassword(currentPassword, newPassword);
        return {};
    } catch (error) {
        logDebug('error on changeOwnPassword', getFullErrorMessage(error));
        return {error};
    }
};

export const exportPersonalData = async (serverUrl: string, userId: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        await client.exportPersonalData(userId);
        return {userId};
    } catch (error) {
        logDebug('error on exportPersonalData', getFullErrorMessage(error));
        return {error};
    }
};

export const assignUserRole = async (serverUrl: string, userId: string, appRoleId: string, resourceId: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        await client.createUserAppRoleAssignment(userId, {appRoleId, resourceId});
        return {userId};
    } catch (error) {
        logDebug('error on assignUserRole', getFullErrorMessage(error));
        return {error};
    }
};
