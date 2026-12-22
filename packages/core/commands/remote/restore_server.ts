// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import NetInfo from '@react-native-community/netinfo';
import {DeviceEventEmitter} from 'react-native';

import {wipeServerDatabaseWithRetry} from '@plaatfm/core/commands/local/wipe';
import {setCurrentUserId} from '@plaatfm/core/commands/local/system';
import {loginEntry} from '@plaatfm/core/commands/remote/entry';
import {fetchMe} from '@plaatfm/core/commands/remote/user';
import {Events, Launch} from '@plaatfm/core/constants';
import {HTTP_UNAUTHORIZED} from '@plaatfm/core/constants/network';
import DatabaseManager from '@plaatfm/core/database/manager';
import {getServerCredentials} from '@plaatfm/core/utils/credentials';
import {determineRouteFromLaunchProps} from '@plaatfm/core/auth/launch';
import {getFullErrorMessage, isErrorWithStatusCode} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';
import {navigateToPath} from '@plaatfm/core/utils/navigation';

type Result = {error?: unknown};

/**
 * Ported from refs/mattermost-mobile/app/actions/remote/restore_server.ts.
 *
 * Runs after the corrupted server database was wiped: re-authenticate from the
 * stored credentials, reload the entry data, and navigate back into the app.
 */
export const restoreServerAfterDatabaseWipe = async (serverUrl: string): Promise<Result> => {
    try {
        const netInfo = await NetInfo.fetch();
        if (!netInfo.isConnected) {
            return {error: 'no_connection'};
        }

        const credentials = await getServerCredentials(serverUrl);
        if (!credentials) {
            return {error: 'no_credentials'};
        }

        // Restore the current user before opening the WS so doReconnect can resolve them.
        const {user, error: fetchError} = await fetchMe(serverUrl);
        if (!user) {
            // the server database was just wiped, so forceLogoutIfNecessary has no currentUserId to key off of
            if (isErrorWithStatusCode(fetchError) && fetchError.status_code === HTTP_UNAUTHORIZED) {
                logDebug('restoreServerAfterDatabaseWipe: 401 on fetchMe', serverUrl, getFullErrorMessage(fetchError));
                DeviceEventEmitter.emit(Events.SERVER_LOGOUT, {serverUrl, removeServer: false});
                return {};
            }
            return {error: fetchError};
        }
        const {error: setUserError} = await setCurrentUserId(serverUrl, user.id);
        if (setUserError) {
            return {error: setUserError};
        }

        const {error: loginError} = await loginEntry({serverUrl});
        if (loginError) {
            // when there is a login error ensure to wipe all data to reinforce security
            await wipeServerDatabaseWithRetry(serverUrl);
            return {error: loginError};
        }

        // Update last_active_at so withServerDatabase picks up the new db instance after wipe.
        await DatabaseManager.setActiveServerDatabase(serverUrl);
        await DatabaseManager.updatePersistenceFlag(serverUrl, '');

        const launchRoute = await determineRouteFromLaunchProps({
            launchType: Launch.Normal,
            serverUrl,
            coldStart: true,
        });
        navigateToPath(launchRoute.route, launchRoute.params, true);
        return {};
    } catch (error) {
        logDebug('error on restoreServerAfterDatabaseWipe', getFullErrorMessage(error));
        return {error};
    }
};
