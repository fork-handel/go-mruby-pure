// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import DatabaseManager from '@plaatfm/core/database/manager';
import {getServerCredentials} from '@plaatfm/core/utils/credentials';
import SecurityManager from '@plaatfm/core/managers/security_manager';
import {getConfig} from '@plaatfm/core/queries/servers/system';
import {logDebug} from '@plaatfm/core/utils/log';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';

import {fetchMe} from '@plaatfm/core/commands/remote/user';
import {prepareEntryModelsForDeletion} from '@plaatfm/core/queries/servers/entry';
import {fetchDrives} from '@plaatfm/core/commands/remote/drive';
import {fetchGroups} from '@plaatfm/core/commands/remote/group';
import {fetchApplications} from '@plaatfm/core/commands/remote/application';
import {fetchTags} from '@plaatfm/core/commands/remote/tag';
import {fetchCapabilities} from '@plaatfm/core/commands/remote/capability';
import {fetchMyAbilities, fetchRoleDefinitions} from '@plaatfm/core/commands/remote/role';
import {fetchApps} from '@plaatfm/core/commands/remote/external-app';
import {loadWebConfig} from '@plaatfm/core/utils/web_config_store';

export async function fetchAppEntryData(serverUrl: string, fetchOnly = false) {
    try {
        const [me, drives, groups, applications, tags, capabilities] = await Promise.all([
            fetchMe(serverUrl, fetchOnly),
            fetchDrives(serverUrl, fetchOnly),
            fetchGroups(serverUrl, undefined, fetchOnly),
            fetchApplications(serverUrl, fetchOnly),
            fetchTags(serverUrl, fetchOnly),
            fetchCapabilities(serverUrl),
            loadWebConfig(serverUrl),
            fetchApps(serverUrl),
        ]);

        // Mirror of prepareEntryModelsForDeletion: prepare deletions for
        // local groups the completed entry fetch no longer reports.
        if (!fetchOnly && groups && 'groups' in groups) {
            const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
            const promises = await prepareEntryModelsForDeletion({
                operator,
                groups: groups.groups,
                groupsFetchComplete: true,
            });
            const models = (await Promise.all(promises)).flat();
            if (models.length) {
                await operator.batchRecords(models, 'fetchAppEntryData');
            }
        }

        // Mattermost's entry action fetches roles for the signed-in user; here
        // the role/permission split is OpenCloud's, so abilities are fetched
        // from the user entry() just wrote.
        if (!fetchOnly && me && 'user' in me && me.user?.id) {
            await fetchMyAbilities(serverUrl, me.user.id);
        }

        return {me, drives, groups, applications, tags, capabilities};
    } catch (error) {
        logDebug('error on fetchAppEntryData', getFullErrorMessage(error));
        return {error};
    }
}

/**
 * refs/mattermost-mobile/app/actions/remote/entry/login.ts `loginEntry`: right
 * after sign-in, fetch the server data every screen observes into the server
 * database. Screens never fetch for themselves -- they observe WatermelonDB
 * (`queries/servers/*` via withObservables), so if this doesn't run they show
 * nothing (e.g. admin settings waits on role definitions forever).
 */
export async function loginEntry({serverUrl}: {serverUrl: string}): Promise<{error?: unknown}> {
    const [entry, roles] = await Promise.all([fetchAppEntryData(serverUrl), fetchRoleDefinitions(serverUrl)]);

    if ('error' in entry && entry.error) {
        return {error: entry.error};
    }
    if ('error' in roles && roles.error) {
        return {error: roles.error};
    }

    // refs loginEntry: register the server's security config with
    // SecurityManager once we hold a token for it.
    try {
        const credentials = await getServerCredentials(serverUrl);
        if (credentials?.token) {
            const {database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
            const config = (await getConfig(database)) as SecurityClientConfig;
            await SecurityManager.addServer(serverUrl, config, false);
        }
    } catch (error) {
        logDebug('error on loginEntry', getFullErrorMessage(error));
        return {error};
    }

    return {};
}
