import {Q} from '@nozbe/watermelondb';
import type {Database, Model, Query} from '@nozbe/watermelondb';
import {of as of$} from 'rxjs';
import {map, switchMap} from 'rxjs/operators';

import {MM_TABLES} from '@/constants/database';
import type MatrixSyncStateModel from '@/database/models/sync_state';

const {SYNC_STATE} = MM_TABLES.SERVER;

/**
 * Read/prepare side for the Matrix sync-state KV rows (root pattern:
 * `packages/core/queries/servers/*`). Commands use the `prepare*` builders
 * and batch them via the operator; the chat sync adapter reads through
 * `getSyncStateValue`. Writes never happen here.
 */

export const getSyncStateRow = async (database: Database, key: string): Promise<MatrixSyncStateModel | undefined> => {
    const rows = await database.get<MatrixSyncStateModel>(SYNC_STATE).query(Q.where('key', key), Q.take(1)).fetch();
    return rows[0];
};

export const getSyncStateValue = async (database: Database, key: string): Promise<string | null> => {
    const row = await getSyncStateRow(database, key);
    return row?.value ?? null;
};

export const querySyncState = (database: Database, key: string): Query<MatrixSyncStateModel> =>
    database.get<MatrixSyncStateModel>(SYNC_STATE).query(Q.where('key', key), Q.take(1));

export const observeSyncStateValue = (database: Database, key: string) =>
    querySyncState(database, key)
        .observe()
        .pipe(
            switchMap((result) => (result.length ? result[0].observe() : of$(undefined))),
            map((row) => row?.value ?? null),
        );

export const prepareSetSyncStateValue = async (database: Database, key: string, value: string): Promise<Model[]> => {
    const existing = await getSyncStateRow(database, key);
    if (existing) {
        return [
            existing.prepareUpdate((row) => {
                row.value = value;
            }),
        ];
    }
    return [
        database.get<MatrixSyncStateModel>(SYNC_STATE).prepareCreate((row) => {
            row.key = key;
            row.value = value;
        }),
    ];
};

export const prepareDeleteSyncState = async (row: MatrixSyncStateModel): Promise<Model[]> => [
    row.prepareDestroyPermanently(),
];
