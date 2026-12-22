// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Database, Q} from '@nozbe/watermelondb';
import {of as of$} from 'rxjs';
import {switchMap} from 'rxjs/operators';

import {MM_TABLES} from '@plaatfm/core/constants/database';

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import type ApplicationModel from '@plaatfm/core/database/models/server/application';

const {
    SERVER: {APPLICATION},
} = MM_TABLES;

export const getApplicationById = async (database: Database, applicationId: string) => {
    try {
        return await database.get<ApplicationModel>(APPLICATION).find(applicationId);
    } catch {
        return undefined;
    }
};

/** Columns the application lists render (see GROUP_LIST_COLUMNS in group.ts). */
const APPLICATION_LIST_COLUMNS = ['application_id', 'display_name', 'app_roles'];

export const observeApplication = (database: Database, applicationId: string) => {
    return database
        .get<ApplicationModel>(APPLICATION)
        .query(Q.where('id', applicationId), Q.take(1))
        .observe()
        .pipe(switchMap((result) => (result.length ? result[0].observe() : of$(undefined))));
};

export const queryAllApplications = (database: Database) => {
    return database.get<ApplicationModel>(APPLICATION).query(Q.sortBy('display_name', Q.asc));
};

export const observeAllApplications = (database: Database) => {
    return queryAllApplications(database).observeWithColumns(APPLICATION_LIST_COLUMNS);
};

export async function prepareApplications(
    operator: ServerDataOperator,
    applications: Record<string, any>[],
): Promise<ApplicationModel[]> {
    return operator.handleApplications({applications, prepareRecordsOnly: true});
}
