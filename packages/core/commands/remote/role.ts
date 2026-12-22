// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {SYSTEM_IDENTIFIERS} from '@plaatfm/core/constants/database';
import {setUserRoles} from '@plaatfm/core/commands/local/user';
import DatabaseManager from '@plaatfm/core/database/manager';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {rulesFor, setPermissions, setRole} from '@plaatfm/core/store/abilities_store';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

export const fetchRoleDefinitions = async (serverUrl: string, fetchOnly = false) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const roleDefinitions = await client.getRoleDefinitions();
        if (!fetchOnly && roleDefinitions) {
            await operator.handleSystem({
                systems: [{id: SYSTEM_IDENTIFIERS.ROLE_DEFINITIONS, value: roleDefinitions}],
                prepareRecordsOnly: false,
            });
        }
        return {roleDefinitions};
    } catch (error) {
        logDebug('error on fetchRoleDefinitions', getFullErrorMessage(error));
        return {error};
    }
};

export const fetchMyAbilities = async (serverUrl: string, userId: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const [roles, assignments, permissions] = await Promise.all([
            client.listRoles(),
            client.listAssignments(userId),
            client.listPermissionNames(userId),
        ]);
        const assigned = assignments.find((assignment: {roleId?: string}) => !!assignment.roleId);
        const assignedRoleIds = new Set(
            assignments.map((assignment: {roleId?: string}) => assignment.roleId).filter(Boolean),
        );
        const assignedRoles = roles.filter(
            (role: {id?: string; name?: string}) => role.id && assignedRoleIds.has(role.id),
        );
        const roleNames = assignedRoles
            .map((role: {name?: string}) => role.name)
            .filter((name): name is string => !!name);

        setRole(
            serverUrl,
            roles.find((role: {id: string; displayName?: string; name?: string}) => role.id === assigned?.roleId) ??
                null,
        );
        setPermissions(serverUrl, permissions);

        // The account's roles and the permissions they grant are the server data
        // every screen observes, so they go into the server database the way
        // mattermost stores them: `user.roles` names the role, the Role table
        // holds its permissions. The abilities store above stays the
        // synchronous source for extension visibility.
        await operator.handleRole({
            roles: roleNames.map((name) => ({name, permissions: rulesFor(permissions)})),
            prepareRecordsOnly: false,
        });
        await setUserRoles(serverUrl, userId, roleNames);
        return {roles, permissions, role: assigned?.roleId ?? null};
    } catch (error) {
        logDebug('error on fetchMyAbilities', getFullErrorMessage(error));
        return {error};
    }
};
