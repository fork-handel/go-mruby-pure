// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Database, Q} from '@nozbe/watermelondb';
import {of as of$} from 'rxjs';
import {switchMap} from 'rxjs/operators';

import {MM_TABLES} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import type ActivityModel from '@plaatfm/core/database/models/server/activity';

const {
    SERVER: {ACTIVITY},
} = MM_TABLES;

export const getActivityById = async (database: Database, activityId: string) => {
    try {
        return await database.get<ActivityModel>(ACTIVITY).find(activityId);
    } catch {
        return undefined;
    }
};

export const observeActivity = (database: Database, activityId: string) => {
    return database
        .get<ActivityModel>(ACTIVITY)
        .query(Q.where('id', activityId), Q.take(1))
        .observe()
        .pipe(switchMap((result) => (result.length ? result[0].observe() : of$(undefined))));
};

export const queryAllActivities = (database: Database) => {
    return database.get<ActivityModel>(ACTIVITY).query(Q.sortBy('last_fetched_at', Q.desc));
};

export const observeActivities = (database: Database) => {
    // Only the columns the activity UI renders (plus the sort column) drive
    // emissions; a raw_json refresh must not rebuild every consumer's list.
    return queryAllActivities(database).observeWithColumns(['activity_id', 'times', 'template', 'last_fetched_at']);
};

/** `observeActivities` for a server URL, resolving the server database here so UI never imports the manager. */
export const observeActivitiesForServer = (serverUrl: string) => {
    try {
        const {database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        return observeActivities(database);
    } catch {
        return of$([]);
    }
};

export async function prepareActivities(
    operator: ServerDataOperator,
    activities: Record<string, any>[],
): Promise<ActivityModel[]> {
    return operator.handleActivities({activities, prepareRecordsOnly: true});
}
