// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import DatabaseManager from '@/database/manager';
import NetworkManager from '@/managers/network_manager';
import {getDriveById, prepareDeleteDrive, queryAllDrives} from '@/queries/servers/drive';
import {getFullErrorMessage} from '@/utils/errors';
import {logDebug} from '@/utils/log';

import type {Model} from '@nozbe/watermelondb';

export const fetchDrives = async (serverUrl: string, fetchOnly = false) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator, database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const drives = await client.getDrives();
        if (!fetchOnly) {
            // The server's drive list is authoritative: a cached row it no
            // longer reports was revoked (membership removed, drive
            // deleted) — prune it, or the spaces list keeps showing a
            // space the user no longer belongs to forever (upsert-only
            // never removed it). Same diff-and-batch shape as
            // fetchSharedWithMe; runs even for an empty list.
            const serverIds = new Set(drives.map((drive) => drive.id));
            const existing = await queryAllDrives(database).fetch();
            const models: Model[] = [];

            if (drives.length) {
                const prepared = await operator.handleDrives({
                    drives: drives as unknown as Record<string, any>[],
                    prepareRecordsOnly: true,
                });
                models.push(...prepared);
            }

            for (const record of existing) {
                if (!serverIds.has(record.id)) {
                    models.push(...(await prepareDeleteDrive(record)));
                }
            }

            if (models.length) {
                await operator.batchRecords(models, 'fetchDrives');
            }
        }
        return {drives};
    } catch (error) {
        logDebug('error on fetchDrives', getFullErrorMessage(error));
        return {error};
    }
};

export const fetchAllDrives = async (serverUrl: string, fetchOnly = false) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator, database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const drives = await client.getAllDrives();
        if (!fetchOnly) {
            const serverIds = new Set(drives.map((drive) => drive.id));
            const existing = await queryAllDrives(database).fetch();
            const models: Model[] = [];

            if (drives.length) {
                const prepared = await operator.handleDrives({
                    drives: drives as unknown as Record<string, any>[],
                    prepareRecordsOnly: true,
                });
                models.push(...prepared);
            }

            for (const record of existing) {
                if (!serverIds.has(record.id)) {
                    models.push(...(await prepareDeleteDrive(record)));
                }
            }

            if (models.length) {
                await operator.batchRecords(models, 'fetchAllDrives');
            }
        }
        return {drives};
    } catch (error) {
        logDebug('error on fetchAllDrives', getFullErrorMessage(error));
        return {error};
    }
};

export const fetchDriveById = async (serverUrl: string, driveId: string, fetchOnly = false) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const drive = await client.getDrive(driveId);
        if (!fetchOnly && drive) {
            await operator.handleDrives({drives: [drive as unknown as Record<string, any>], prepareRecordsOnly: false});
        }
        return {drive};
    } catch (error) {
        logDebug('error on fetchDriveById', getFullErrorMessage(error));
        return {error};
    }
};

export const createDrive = async (
    serverUrl: string,
    data: {name: string; quota?: {total?: number}; description?: string},
) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const drive = await client.createDrive(data);
        if (drive) {
            await operator.handleDrives({drives: [drive as unknown as Record<string, any>], prepareRecordsOnly: false});
        }
        return {drive};
    } catch (error) {
        logDebug('error on createDrive', getFullErrorMessage(error));
        return {error};
    }
};

export const updateDrive = async (serverUrl: string, driveId: string, data: Record<string, any>) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const drive = await client.updateDrive(driveId, data);
        if (drive) {
            await operator.handleDrives({drives: [drive as unknown as Record<string, any>], prepareRecordsOnly: false});
        }
        return {drive};
    } catch (error) {
        logDebug('error on updateDrive', getFullErrorMessage(error));
        return {error};
    }
};

export const disableDrive = async (serverUrl: string, driveId: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        await client.disableDrive(driveId);
        const drive = await getDriveById(database, driveId);
        if (drive) {
            await database.write(async () => {
                await drive.update((d: any) => {
                    d.rootDeletedState = 'trashed';
                });
            });
        }
        return {drive};
    } catch (error) {
        logDebug('error on disableDrive', getFullErrorMessage(error));
        return {error};
    }
};

export const deleteDrive = async (serverUrl: string, driveId: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {database, operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        await client.deleteDrive(driveId);
        const drive = await getDriveById(database, driveId);
        if (drive) {
            await operator.batchRecords(await prepareDeleteDrive(drive), 'deleteDrive');
        }
        return {drive};
    } catch (error) {
        logDebug('error on deleteDrive', getFullErrorMessage(error));
        return {error};
    }
};

export const restoreDrive = async (serverUrl: string, driveId: string, name: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const drive = await client.restoreDrive(driveId, name);
        if (drive) {
            await operator.handleDrives({drives: [drive as unknown as Record<string, any>], prepareRecordsOnly: false});
        }
        return {drive};
    } catch (error) {
        logDebug('error on restoreDrive', getFullErrorMessage(error));
        return {error};
    }
};
