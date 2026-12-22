import {Preferences} from '@plaatfm/core/constants';
import DatabaseManager from '@plaatfm/core/database/manager';
import {getCurrentUserId} from '@plaatfm/core/queries/servers/system';
import {logError} from '@plaatfm/core/utils/log';

import {THEME_PREFERENCE_NAME, type ThemeName} from '@plaatfm/core/context/theme';

/**
 * Local counterpart of mattermost's `savePreference`
 * (refs/mattermost-mobile/app/actions/remote/preference.ts).
 *
 * OpenCloud has no user-preference endpoint (no `preferences` route in
 * server/opencloud/upstream/services), so unlike mattermost there is no
 * remote call followed by a websocket write: the preference row is written
 * straight to the server database and the theme provider observes it.
 */
export const savePreference = async (serverUrl: string, preferences: PreferenceType[], prepareRecordsOnly = false) => {
    try {
        const {operator} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const records = await operator.handlePreferences({preferences, prepareRecordsOnly});
        return {preferences: records};
    } catch (error) {
        logError('Failed savePreference', error);
        return {error};
    }
};

export const saveThemePreference = async (serverUrl: string, name: ThemeName) => {
    try {
        const {database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const userId = await getCurrentUserId(database);
        const preference: PreferenceType = {
            category: Preferences.CATEGORIES.THEME,
            name: THEME_PREFERENCE_NAME,
            user_id: userId,
            value: JSON.stringify({name}),
        };
        return await savePreference(serverUrl, [preference]);
    } catch (error) {
        logError('Failed saveThemePreference', error);
        return {error};
    }
};
