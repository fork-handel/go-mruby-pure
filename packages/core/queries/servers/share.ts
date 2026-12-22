// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Database, Q} from '@nozbe/watermelondb';
import {of as of$} from 'rxjs';
import {switchMap} from 'rxjs/operators';

import {MM_TABLES} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import type ShareModel from '@plaatfm/core/database/models/server/share';

const {
    SERVER: {SHARE},
} = MM_TABLES;

export const getShareById = async (database: Database, shareId: string) => {
    try {
        return await database.get<ShareModel>(SHARE).find(shareId);
    } catch {
        return undefined;
    }
};

/**
 * Columns the share lists render (see GROUP_LIST_COLUMNS in group.ts).
 * `raw_json` is included because `shareToPermission` derives the Permission
 * payload from it, so any server-side field change must emit.
 */
const SHARE_LIST_COLUMNS = [
    'resource_id',
    'drive_id',
    'roles',
    'granted_to_v2',
    'granted_to_identities',
    'link',
    'invitation',
    'expiration_date_time',
    'created_date_time',
    'has_password',
    'libre_graph_permissions_actions',
    'raw_json',
];

export const observeShare = (database: Database, shareId: string) => {
    return database
        .get<ShareModel>(SHARE)
        .query(Q.where('id', shareId), Q.take(1))
        .observe()
        .pipe(switchMap((result) => (result.length ? result[0].observe() : of$(undefined))));
};

export const querySharesForResource = (database: Database, resourceId: string) => {
    return database.get<ShareModel>(SHARE).query(Q.where('resource_id', resourceId));
};

export const observeSharesForResource = (database: Database, resourceId: string) => {
    return querySharesForResource(database, resourceId).observeWithColumns(SHARE_LIST_COLUMNS);
};

/** `observeSharesForResource` for a server URL, resolving the server database here so hooks never import the manager (`observeActivitiesForServer`'s shape). */
export const observeSharesForResourceForServer = (serverUrl: string, resourceId: string) => {
    try {
        const {database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        return observeSharesForResource(database, resourceId);
    } catch {
        return of$([] as ShareModel[]);
    }
};

export const querySharesForDrive = (database: Database, driveId: string) => {
    return database.get<ShareModel>(SHARE).query(Q.where('drive_id', driveId));
};

export const observeSharesForDrive = (database: Database, driveId: string) => {
    return querySharesForDrive(database, driveId).observeWithColumns(SHARE_LIST_COLUMNS);
};

export const shareToPermission = (share: ShareModel) => {
    try {
        const raw = JSON.parse(share.rawJson || '{}') as Record<string, unknown>;
        return {...raw, id: share.id} as unknown as import('@plaatfm/core/client/rest/types').Permission;
    } catch {
        return {id: share.id} as unknown as import('@plaatfm/core/client/rest/types').Permission;
    }
};

export async function prepareShares(
    operator: ServerDataOperator,
    shares: Record<string, any>[],
): Promise<ShareModel[]> {
    return operator.handleShares({shares, prepareRecordsOnly: true});
}
