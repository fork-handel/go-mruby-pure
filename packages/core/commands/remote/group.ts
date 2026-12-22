// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import DatabaseManager from '@plaatfm/core/database/manager';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getGroupById, prepareDeleteGroup, queryAllGroups, queryGroupMembershipForGroup} from '@plaatfm/core/queries/servers/group';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

import type {Model} from '@nozbe/watermelondb';

export const fetchGroups = async (serverUrl: string, search?: string, fetchOnly = false) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator, database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const groups = await client.listGroups(search);
        if (!fetchOnly) {
            const models: Model[] = [];
            if (groups.length) {
                models.push(
                    ...(await operator.handleGroups({
                        groups: groups as unknown as Record<string, any>[],
                        prepareRecordsOnly: true,
                    })),
                );
            }
            // A search-filtered list is not authoritative; only prune on a full list.
            if (!search) {
                const fetchedIds = new Set(groups.map((g) => g.id));
                for (const group of await queryAllGroups(database).fetch()) {
                    if (!fetchedIds.has(group.id)) {
                        models.push(...(await prepareDeleteGroup(group)));
                    }
                }
            }
            if (models.length) {
                await operator.batchRecords(models, 'fetchGroups');
            }
        }
        return {groups};
    } catch (error) {
        logDebug('error on fetchGroups', getFullErrorMessage(error));
        return {error};
    }
};

export const fetchGroupById = async (serverUrl: string, groupId: string, fetchOnly = false) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const group = await client.getGroup(groupId);
        if (!fetchOnly && group) {
            await operator.handleGroups({groups: [group as unknown as Record<string, any>], prepareRecordsOnly: false});
        }
        return {group};
    } catch (error) {
        logDebug('error on fetchGroupById', getFullErrorMessage(error));
        return {error};
    }
};

/**
 * Lookup by display name for validation (exists-checks in admin forms).
 * The `fetchOnly=true` stays inside the action layer — mattermost's
 * lookups (`fetchChannelByName(…, true)`) are called by remote actions,
 * never by screens; the screen calls this semantic fetcher with no
 * fetchOnly argument and the result is never synced to the database.
 */
export const fetchGroupByName = async (serverUrl: string, name: string) => {
    return fetchGroupById(serverUrl, name, true);
};

/**
 * Transient server search for the share invite form. Results are a search
 * snapshot, not a synced collection: the underlying fetchGroups runs
 * fetchOnly internally and nothing is written to or pruned from the
 * Group table (a search-filtered list is not authoritative).
 */
export const searchGroups = async (serverUrl: string, term: string) => {
    return fetchGroups(serverUrl, term, true);
};

export const createGroup = async (serverUrl: string, data: {displayName: string}) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const group = await client.createGroup(data);
        if (group) {
            await operator.handleGroups({groups: [group as unknown as Record<string, any>], prepareRecordsOnly: false});
        }
        return {group};
    } catch (error) {
        logDebug('error on createGroup', getFullErrorMessage(error));
        return {error};
    }
};

export const updateGroup = async (serverUrl: string, groupId: string, patch: Record<string, any>) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        await client.updateGroup(groupId, patch);
        const group = await client.getGroup(groupId);
        if (group?.id) {
            await operator.handleGroups({groups: [group as unknown as Record<string, any>], prepareRecordsOnly: false});
        }
        return {group};
    } catch (error) {
        logDebug('error on updateGroup', getFullErrorMessage(error));
        return {error};
    }
};

export const deleteGroup = async (serverUrl: string, groupId: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {database, operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        await client.deleteGroup(groupId);
        const group = await getGroupById(database, groupId);
        if (group) {
            await operator.batchRecords(await prepareDeleteGroup(group), 'deleteGroup');
        }
        return {group};
    } catch (error) {
        logDebug('error on deleteGroup', getFullErrorMessage(error));
        return {error};
    }
};

export const fetchGroupMembers = async (serverUrl: string, groupId: string, fetchOnly = false) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator, database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const members = await client.listGroupMembers(groupId);
        if (!fetchOnly) {
            const users = members as unknown as Record<string, any>[];
            const models: Model[] = [];
            if (users.length) {
                models.push(...(await operator.handleUsers({users, prepareRecordsOnly: true})));
            }
            const memberships = users.map((u) => ({group_id: groupId, user_id: u.id}));
            if (memberships.length) {
                models.push(
                    ...(await operator.handleGroupMemberships({
                        groupMemberships: memberships,
                        prepareRecordsOnly: true,
                    })),
                );
            }
            const serverUserIds = new Set(users.map((u) => u.id));
            for (const record of await queryGroupMembershipForGroup(database, groupId).fetch()) {
                if (!serverUserIds.has(record.userId)) {
                    models.push(record.prepareDestroyPermanently());
                }
            }
            if (models.length) {
                await operator.batchRecords(models, 'fetchGroupMembers');
            }
        }
        return {members};
    } catch (error) {
        logDebug('error on fetchGroupMembers', getFullErrorMessage(error));
        return {error};
    }
};

export const addGroupMember = async (serverUrl: string, groupId: string, userId: string) => {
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
        logDebug('error on addGroupMember', getFullErrorMessage(error));
        return {error};
    }
};

export const removeGroupMember = async (serverUrl: string, groupId: string, userId: string) => {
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
        logDebug('error on removeGroupMember', getFullErrorMessage(error));
        return {error};
    }
};
