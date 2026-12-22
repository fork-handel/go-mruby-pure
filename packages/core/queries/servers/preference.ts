import {Database, Q} from '@nozbe/watermelondb';

import {Preferences} from '@plaatfm/core/constants';
import {MM_TABLES} from '@plaatfm/core/constants/database';

import type PreferenceModel from '@plaatfm/core/database/models/server/preference';

const {
    SERVER: {PREFERENCE},
} = MM_TABLES;
const {THEME} = Preferences.CATEGORIES;

/**
 * Port of refs/mattermost-mobile/app/queries/servers/preference.ts.
 * `queryPreferencesByCategoryAndName` returns a query (not a promise) so the
 * theme provider can `observeWithColumns(['value'])` it.
 */
export const queryPreferencesByCategoryAndName = (
    database: Database,
    category: string,
    name?: string,
    value?: string,
) => {
    const clauses = [Q.where('category', category)];
    if (name != null) {
        clauses.push(Q.where('name', name));
    }
    if (value != null) {
        clauses.push(Q.where('value', value));
    }
    return database.get<PreferenceModel>(PREFERENCE).query(...clauses);
};

/**
 * The theme preference rows. Mattermost keys these by team id; this app has
 * no teams, so the row is a single `theme` preference per server database.
 */
export const queryThemePreferences = (database: Database, teamId?: string) => {
    return queryPreferencesByCategoryAndName(database, THEME, teamId);
};
