// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import DatabaseManager from '@plaatfm/core/database/manager';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {queryAllApplications} from '@plaatfm/core/queries/servers/application';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

import type {Model} from '@nozbe/watermelondb';

export const fetchApplications = async (serverUrl: string, fetchOnly = false) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator, database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const applications = await client.getApplications();
        if (!fetchOnly) {
            const serverIds = new Set(applications.map((app) => app.id));
            const existing = await queryAllApplications(database).fetch();
            const models: Model[] = [];

            if (applications.length) {
                const prepared = await operator.handleApplications({
                    applications: applications as unknown as Record<string, any>[],
                    prepareRecordsOnly: true,
                });
                models.push(...prepared);
            }

            for (const record of existing) {
                if (!serverIds.has(record.id)) {
                    models.push(record.prepareDestroyPermanently());
                }
            }

            if (models.length) {
                await operator.batchRecords(models, 'fetchApplications');
            }
        }
        return {applications};
    } catch (error) {
        logDebug('error on fetchApplications', getFullErrorMessage(error));
        return {error};
    }
};

export const fetchApplicationById = async (serverUrl: string, applicationId: string, fetchOnly = false) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const application = await client.getApplication(applicationId);
        if (!fetchOnly && application) {
            await operator.handleApplications({
                applications: [application as unknown as Record<string, any>],
                prepareRecordsOnly: false,
            });
        }
        return {application};
    } catch (error) {
        logDebug('error on fetchApplicationById', getFullErrorMessage(error));
        return {error};
    }
};
