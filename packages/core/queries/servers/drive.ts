// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Database, Q} from '@nozbe/watermelondb';
import {of as of$} from 'rxjs';
import {distinctUntilChanged, map, switchMap} from 'rxjs/operators';

import {buildSpace, type Space} from '@plaatfm/core/client/domain';
import {MM_TABLES} from '@plaatfm/core/constants/database';

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import type DriveModel from '@plaatfm/core/database/models/server/drive';
import type {Model} from '@nozbe/watermelondb';

type DriveSnapshot = {id: string; rawJson: string};

const {
    SERVER: {DRIVE},
} = MM_TABLES;

export const getDriveById = async (database: Database, driveId: string) => {
    try {
        return await database.get<DriveModel>(DRIVE).find(driveId);
    } catch {
        return undefined;
    }
};

export const prepareDeleteDrive = async (drive: DriveModel): Promise<Model[]> => {
    try {
        const preparedModels: Model[] = [drive.prepareDestroyPermanently()];
        const preparedShareIds = new Set<string>();

        const resources = await drive.resources.fetch().catch(() => []);
        for (const resource of resources) {
            preparedModels.push(resource.prepareDestroyPermanently());

            const shares = await resource.shares.fetch().catch(() => []);
            for (const share of shares) {
                if (!preparedShareIds.has(share.id)) {
                    preparedShareIds.add(share.id);
                    preparedModels.push(share.prepareDestroyPermanently());
                }
            }

            const resourceTags = await resource.resourceTags.fetch().catch(() => []);
            for (const resourceTag of resourceTags) {
                preparedModels.push(resourceTag.prepareDestroyPermanently());
            }
        }

        // A share row belongs to both its drive and its resource, so the
        // drive-level query returns rows already collected above; dedupe by id.
        const shares = await drive.shares.fetch().catch(() => []);
        for (const share of shares) {
            if (!preparedShareIds.has(share.id)) {
                preparedShareIds.add(share.id);
                preparedModels.push(share.prepareDestroyPermanently());
            }
        }

        return preparedModels;
    } catch {
        return [];
    }
};

export const observeDrive = (database: Database, driveId: string) => {
    return database
        .get<DriveModel>(DRIVE)
        .query(Q.where('id', driveId), Q.take(1))
        .observe()
        .pipe(switchMap((result) => (result.length ? result[0].observe() : of$(undefined))));
};

export const queryAllDrives = (database: Database) => {
    return database.get<DriveModel>(DRIVE).query(Q.sortBy('name', Q.asc));
};

export const queryDrivesByType = (database: Database, driveType: string) => {
    return database.get<DriveModel>(DRIVE).query(Q.where('drive_type', driveType), Q.sortBy('name', Q.asc));
};

/**
 * The columns the spaces surfaces render. `observeWithColumns` for exactly
 * those (mattermost-mobile's pattern, as in queries/servers/resource.ts):
 * plain `Query.observe()` does not emit when a drive row is updated in
 * place, so disabling a space (root.deleted.state -> 'trashed' written by
 * the refetch) left its tile on screen until remount.
 */
const DRIVE_LIST_COLUMNS = [
    'name',
    'description',
    'drive_type',
    'drive_alias',
    'web_url',
    'quota_total',
    'quota_used',
    'root_deleted_state',
    'raw_json',
];

export const observeDrives = (database: Database) => {
    return queryAllDrives(database).observeWithColumns(DRIVE_LIST_COLUMNS);
};

const sameDriveSnapshots = (a: DriveSnapshot[], b: DriveSnapshot[]) => {
    return (
        a.length === b.length &&
        a.every((drive, index) => {
            const other = b[index];
            return drive.id === other.id && drive.rawJson === other.rawJson;
        })
    );
};

/** A drive row as the `Space` object screens render (the server's JSON, normalised). */
export const spaceFromDriveModel = (drive: DriveModel): Space => buildSpace(JSON.parse(drive.rawJson));

/**
 * The drives as the `Space` objects screens render (what the deleted
 * `useDrives` hook returned). The transformer keeps the server's JSON in
 * `raw_json`, so `buildSpace` sees exactly what it did when the hook called
 * it on `client.getDrives()`.
 *
 * A drive row write re-emits the whole collection; compare the raw snapshots
 * first so unrelated writes (quota, last_fetched_at, ...) do not rebuild every
 * `Space` and re-render every route that observes them. Same shape as
 * mattermost's saved-messages chain: map to the comparable value, narrow, then
 * map to what the screen consumes.
 */
export const observeSpaces = (database: Database) => {
    return observeDrives(database).pipe(
        map((drives): DriveSnapshot[] => drives.map((drive) => ({id: drive.id, rawJson: drive.rawJson}))),
        distinctUntilChanged(sameDriveSnapshots),
        map((snapshots) => snapshots.map((snapshot): Space => buildSpace(JSON.parse(snapshot.rawJson)))),
    );
};

export const queryDrivesByOwner = (database: Database, ownerId: string) => {
    return database.get<DriveModel>(DRIVE).query(Q.where('owner_id', ownerId), Q.sortBy('name', Q.asc));
};

export async function prepareDrives(
    operator: ServerDataOperator,
    drives: Record<string, any>[],
): Promise<DriveModel[]> {
    return operator.handleDrives({drives, prepareRecordsOnly: true});
}
