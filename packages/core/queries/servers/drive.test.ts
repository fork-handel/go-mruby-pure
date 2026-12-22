import {Subject} from 'rxjs';
import DatabaseManager from '@plaatfm/core/database/manager';

import {MM_TABLES} from '@plaatfm/core/constants/database';

import TestHelper from '@test/test_helper';

import {getDriveById, observeSpaces, prepareDeleteDrive} from '@plaatfm/core/queries/servers/drive';

import type {Database} from '@nozbe/watermelondb';

// observeSpaces only needs the DRIVE query's observable; a Subject stands in
// for the drive table so the test drives emissions by hand.
const drives = new Subject<{id: string; rawJson: string}[]>();

const database = {
    get: () => ({
        query: () => ({
            observeWithColumns: () => drives.asObservable(),
        }),
    }),
} as unknown as Database;

describe('Drive Queries', () => {
    describe('getDriveById', () => {
        it.todo('add tests for getDriveById');
    });

    describe('prepareDeleteDrive', () => {
        it('prepares the drive, its resources, shares, and resource tags for deletion', async () => {
            await DatabaseManager.init(['https://prepare-delete-drive.example.com']);
            const {database, operator} = DatabaseManager.serverDatabases['https://prepare-delete-drive.example.com']!;

            await operator.handleDrives({
                drives: [{id: 'drive-1', name: 'Space'}],
                prepareRecordsOnly: false,
            });
            await operator.handleResources({
                resources: [
                    {id: 'resource-1', name: 'one.txt', parentReference: {driveId: 'drive-1', path: '/'}},
                    {id: 'resource-2', name: 'two.txt', parentReference: {driveId: 'drive-1', path: '/'}},
                ],
                prepareRecordsOnly: false,
            });
            await operator.handleShares({
                shares: [
                    {id: 'share-drive', drive_id: 'drive-1', resource_id: ''},
                    {id: 'share-resource-1', drive_id: 'drive-1', resource_id: 'resource-1'},
                    {id: 'share-resource-2', drive_id: 'drive-1', resource_id: 'resource-2'},
                ],
                prepareRecordsOnly: false,
            });
            await operator.handleResourceTags({
                resourceTags: [
                    {resource_id: 'resource-1', tag: 'tag-1'},
                    {resource_id: 'resource-2', tag: 'tag-2'},
                ],
                prepareRecordsOnly: false,
            });

            const drive = await getDriveById(database, 'drive-1');
            const records = await prepareDeleteDrive(drive!);

            // 1 drive + 2 resources + 3 unique shares (not 5: resources and drive overlap) + 2 resource tags.
            expect(records).toHaveLength(8);

            await operator.batchRecords(records, 'prepareDeleteDrive.test');
            const {DRIVE, RESOURCE, RESOURCE_TAG, SHARE} = MM_TABLES.SERVER;
            expect(await database.get(DRIVE).query().fetchCount()).toBe(0);
            expect(await database.get(RESOURCE).query().fetchCount()).toBe(0);
            expect(await database.get(SHARE).query().fetchCount()).toBe(0);
            expect(await database.get(RESOURCE_TAG).query().fetchCount()).toBe(0);
            await DatabaseManager.destroyServerDatabase('https://prepare-delete-drive.example.com');
        });

        it('returns an empty array on error', async () => {
            expect(await prepareDeleteDrive(null as never)).toEqual([]);
        });
    });

    describe('observeDrive', () => {
        it.todo('add tests for observeDrive');
    });

    describe('queryAllDrives', () => {
        it.todo('add tests for queryAllDrives');
    });

    describe('queryDrivesByType', () => {
        it.todo('add tests for queryDrivesByType');
    });

    describe('observeDrives', () => {
        it.todo('add tests for observeDrives');
    });

    describe('spaceFromDriveModel', () => {
        it.todo('add tests for spaceFromDriveModel');
    });

    describe('observeSpaces', () => {
        it('does not rebuild spaces when a drive row changes outside raw_json', () => {
            const seen: unknown[][] = [];
            const sub = observeSpaces(database).subscribe((spaces) => seen.push(spaces));
            const rawJson = JSON.stringify({id: 'drive1', name: 'Space'});

            drives.next([{id: 'drive1', rawJson}]);

            const first = seen[0];

            // A quota/last_fetched_at write re-emits the query with the same raw
            // JSON: the mapped Space must keep its identity.
            drives.next([{id: 'drive1', rawJson}]);

            expect(seen).toHaveLength(1);
            expect(seen[0]).toBe(first);

            drives.next([{id: 'drive1', rawJson: JSON.stringify({id: 'drive1', name: 'Renamed'})}]);

            expect(seen).toHaveLength(2);

            sub.unsubscribe();
        });

        // A disabled space arrives as an in-place update of the same drive row
        // (root.deleted.state -> 'trashed'). Plain Query.observe() does not emit
        // for in-place field changes, so observeDrives must use
        // observeWithColumns or the projects list keeps showing the space
        // until remount (found by the spaces e2e, spec 15.4).
        it('=> observeSpaces re-emits when a drive is disabled in place', async () => {
            await DatabaseManager.init(['https://drive-observe-disable.example.com']);
            const {database: testDatabase, operator} =
                DatabaseManager.serverDatabases['https://drive-observe-disable.example.com']!;

            const space = (deletedState?: string) => ({
                id: 'drive-1',
                name: 'Project',
                driveType: 'project',
                root: {id: 'root-1', ...(deletedState ? {deleted: {state: deletedState}} : {})},
            });

            await operator.handleDrives({drives: [space()], prepareRecordsOnly: false});

            const seen: string[][] = [];
            const sub = observeSpaces(testDatabase!).subscribe((spaces) => {
                seen.push(
                    spaces.map(
                        (s) => (s.root as {deleted?: {state?: string}} | undefined)?.deleted?.state ?? 'enabled',
                    ),
                );
            });
            await new Promise((resolve) => setTimeout(resolve, 50));

            await operator.handleDrives({drives: [space('trashed')], prepareRecordsOnly: false});
            await new Promise((resolve) => setTimeout(resolve, 50));
            sub.unsubscribe();

            expect(seen).toContainEqual(['enabled']);
            expect(seen[seen.length - 1]).toEqual(['trashed']);
            await DatabaseManager.destroyServerDatabase('https://drive-observe-disable.example.com');
        });
    });

    describe('queryDrivesByOwner', () => {
        it.todo('add tests for queryDrivesByOwner');
    });

    describe('prepareDrives', () => {
        it.todo('add tests for prepareDrives');
    });
});
