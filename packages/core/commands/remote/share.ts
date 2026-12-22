// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import DatabaseManager from '@plaatfm/core/database/manager';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {fetchSharedWithMe} from '@plaatfm/core/commands/remote/resource';
import {querySharesForDrive, querySharesForResource} from '@plaatfm/core/queries/servers/share';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

import type {Model} from '@nozbe/watermelondb';

export const fetchPermissions = async (serverUrl: string, driveId: string, itemId?: string, fetchOnly = false) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator, database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const {permissions, roles} = await client.listPermissionsAndRoles(driveId, itemId);
        if (!fetchOnly) {
            const models: Model[] = [];
            if (permissions.length) {
                const raws = permissions.map((p) => ({
                    ...(p as unknown as Record<string, any>),
                    resource_id: itemId,
                    drive_id: driveId,
                }));
                models.push(...(await operator.handleShares({shares: raws, prepareRecordsOnly: true})));
            }
            // Prune only this item's shares (the drive root when itemId is undefined).
            const existing = itemId
                ? await querySharesForResource(database, itemId).fetch()
                : (await querySharesForDrive(database, driveId).fetch()).filter((s) => !s.resourceId);
            const serverIds = new Set(permissions.map((p) => p.id));
            for (const record of existing) {
                if (!serverIds.has(record.id)) {
                    models.push(record.prepareDestroyPermanently());
                }
            }
            if (models.length) {
                await operator.batchRecords(models, 'fetchPermissions');
            }
        }
        return {permissions, roles};
    } catch (error) {
        logDebug('error on fetchPermissions', getFullErrorMessage(error));
        return {error};
    }
};

export const invite = async (
    serverUrl: string,
    driveId: string,
    itemId: string | undefined,
    recipients: {objectId: string; '@libre.graph.recipient.type': 'user' | 'group'}[],
    roles: string[],
    expirationDateTime?: string,
) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const permissions = await client.invite(driveId, itemId, recipients, roles, expirationDateTime);
        if (permissions.length) {
            const raws = permissions.map((p) => ({
                ...(p as unknown as Record<string, any>),
                resource_id: itemId,
                drive_id: driveId,
            }));
            await operator.handleShares({shares: raws, prepareRecordsOnly: false});
        }
        return {permissions};
    } catch (error) {
        logDebug('error on invite', getFullErrorMessage(error));
        return {error};
    }
};

export const updatePermission = async (
    serverUrl: string,
    driveId: string,
    itemId: string | undefined,
    permissionId: string,
    patch: Record<string, any>,
) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const permission = await client.updatePermission(driveId, itemId, permissionId, patch);
        if (permission) {
            await operator.handleShares({
                shares: [{...(permission as unknown as Record<string, any>), resource_id: itemId, drive_id: driveId}],
                prepareRecordsOnly: false,
            });
        }
        return {permission};
    } catch (error) {
        logDebug('error on updatePermission', getFullErrorMessage(error));
        return {error};
    }
};

export const deletePermission = async (
    serverUrl: string,
    driveId: string,
    itemId: string | undefined,
    permissionId: string,
) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        await client.deletePermission(driveId, itemId, permissionId);
        const share = await database
            .get('Share')
            .find(permissionId)
            .catch(() => undefined);
        if (share) {
            await database.write(async () => {
                await (share as Model).destroyPermanently();
            });
        }
        return {permissionId};
    } catch (error) {
        logDebug('error on deletePermission', getFullErrorMessage(error));
        return {error};
    }
};

export const createLink = async (
    serverUrl: string,
    driveId: string,
    itemId: string | undefined,
    options: {type: any; displayName?: string; password?: string; expirationDateTime?: string},
) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const permission = await client.createLink(driveId, itemId, options);
        if (permission) {
            await operator.handleShares({
                shares: [{...(permission as unknown as Record<string, any>), resource_id: itemId, drive_id: driveId}],
                prepareRecordsOnly: false,
            });
        }
        return {permission};
    } catch (error) {
        logDebug('error on createLink', getFullErrorMessage(error));
        return {error};
    }
};

export const setLinkPassword = async (
    serverUrl: string,
    driveId: string,
    itemId: string | undefined,
    permissionId: string,
    password: string,
) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const permission = await client.setLinkPassword(driveId, itemId, permissionId, password);
        if (permission) {
            await operator.handleShares({
                shares: [{...(permission as unknown as Record<string, any>), resource_id: itemId, drive_id: driveId}],
                prepareRecordsOnly: false,
            });
        }
        return {permission};
    } catch (error) {
        logDebug('error on setLinkPassword', getFullErrorMessage(error));
        return {error};
    }
};

export const mountShare = async (serverUrl: string, driveId: string, name: string, remoteItemId: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const mounted = await client.mountShare(driveId, name, remoteItemId);
        await fetchSharedWithMe(serverUrl);
        return {mounted};
    } catch (error) {
        logDebug('error on mountShare', getFullErrorMessage(error));
        return {error};
    }
};

export const unmountShare = async (serverUrl: string, driveId: string, itemId: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        await client.unmountShare(driveId, itemId);
        await fetchSharedWithMe(serverUrl);
        return {itemId};
    } catch (error) {
        logDebug('error on unmountShare', getFullErrorMessage(error));
        return {error};
    }
};

export const setShareHidden = async (serverUrl: string, driveId: string, itemId: string, hidden: boolean) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const item = await client.setShareHidden(driveId, itemId, hidden);
        await fetchSharedWithMe(serverUrl);
        return {item};
    } catch (error) {
        logDebug('error on setShareHidden', getFullErrorMessage(error));
        return {error};
    }
};
