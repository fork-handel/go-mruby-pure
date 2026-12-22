// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import DatabaseManager from '@plaatfm/core/database/manager';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

export const fetchActivities = async (serverUrl: string, kql: string, limit?: number, fetchOnly = false) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const activities = await client.getActivities(kql, limit);
        if (!fetchOnly && activities.length) {
            await operator.handleActivities({
                activities: activities as unknown as Record<string, any>[],
                prepareRecordsOnly: false,
            });
        }
        return {activities};
    } catch (error) {
        logDebug('error on fetchActivities', getFullErrorMessage(error));
        return {error};
    }
};
