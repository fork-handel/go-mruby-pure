// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {SYSTEM_IDENTIFIERS} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';
import {logError} from '@plaatfm/core/utils/log';

export async function setCurrentUserId(serverUrl: string, userId: string) {
    try {
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        await operator.handleSystem({
            systems: [{id: SYSTEM_IDENTIFIERS.CURRENT_USER_ID, value: userId}],
            prepareRecordsOnly: false,
        });
        return {currentUserId: userId};
    } catch (error) {
        logError('setCurrentUserId', error);
        return {error};
    }
}

export async function setCurrentDriveId(serverUrl: string, driveId: string) {
    try {
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        await operator.handleSystem({
            systems: [{id: SYSTEM_IDENTIFIERS.CURRENT_DRIVE_ID, value: driveId}],
            prepareRecordsOnly: false,
        });
        return {currentDriveId: driveId};
    } catch (error) {
        logError('setCurrentDriveId', error);
        return {error};
    }
}

export async function storeConfig(serverUrl: string, configs: Record<string, unknown>) {
    try {
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const configRaws = Object.entries(configs).map(([id, value]) => ({id, value}));
        await operator.handleConfigs({configs: configRaws, prepareRecordsOnly: false});
        return {configs};
    } catch (error) {
        logError('storeConfig', error);
        return {error};
    }
}
