import TestHelper from '@test/test_helper';
import DatabaseManager from '@plaatfm/core/database/manager';

import {MM_TABLES} from '@plaatfm/core/constants/database';

import {
    getResourceById,
    isSharedByMeRow,
    observeResourcesByParentPath,
    observeSharedByMeResources,
    observeSharedWithMeResources,
    prepareDeleteResource,
    queryResourcesByIds,
} from '@plaatfm/core/queries/servers/resource';

describe('Resource Queries', () => {
    describe('getResourceById', () => {
        it.todo('add tests for getResourceById');
    });

    describe('prepareDeleteResource', () => {
        it('prepares the resource, its shares, and its resource tags for deletion', async () => {
            await DatabaseManager.init(['https://prepare-delete-resource.example.com']);
            const {database, operator} =
                DatabaseManager.serverDatabases['https://prepare-delete-resource.example.com']!;

            await operator.handleResources({
                resources: [{id: 'res-1', name: 'file.txt', parentReference: {driveId: 'drive-1', path: '/'}}],
                prepareRecordsOnly: false,
            });
            await operator.handleShares({
                shares: [{id: 'share-1', resource_id: 'res-1', drive_id: 'drive-1'}],
                prepareRecordsOnly: false,
            });
            await operator.handleResourceTags({
                resourceTags: [{resource_id: 'res-1', tag: 'tag-1'}],
                prepareRecordsOnly: false,
            });

            const resource = await getResourceById(database, 'res-1');
            const records = await prepareDeleteResource(resource!);

            expect(records).toHaveLength(3);

            await operator.batchRecords(records, 'prepareDeleteResource.test');
            const {RESOURCE, RESOURCE_TAG, SHARE} = MM_TABLES.SERVER;
            expect(await database.get(RESOURCE).query().fetchCount()).toBe(0);
            expect(await database.get(SHARE).query().fetchCount()).toBe(0);
            expect(await database.get(RESOURCE_TAG).query().fetchCount()).toBe(0);
            await DatabaseManager.destroyServerDatabase('https://prepare-delete-resource.example.com');
        });

        it('returns an empty array on error', async () => {
            expect(await prepareDeleteResource(null as never)).toEqual([]);
        });
    });

    describe('queryResourcesByIds', () => {
        it('returns only the resources with the given ids', async () => {
            const serverUrl = 'https://query-resources-by-ids.example.com';
            await DatabaseManager.init([serverUrl]);
            const {database, operator} = DatabaseManager.serverDatabases[serverUrl]!;

            await operator.handleResources({
                resources: [
                    {id: 'res-1', name: 'a.txt', parentReference: {driveId: 'drive-1', path: '/'}},
                    {id: 'res-2', name: 'b.txt', parentReference: {driveId: 'drive-1', path: '/'}},
                    {id: 'res-3', name: 'c.txt', parentReference: {driveId: 'drive-1', path: '/'}},
                ],
                prepareRecordsOnly: false,
            });

            const found = await queryResourcesByIds(database, ['res-1', 'res-3']).fetch();

            expect(found.map((r) => r.id).sort()).toEqual(['res-1', 'res-3']);
            await DatabaseManager.destroyServerDatabase(serverUrl);
        });
    });

    describe('observeResource', () => {
        it.todo('add tests for observeResource');
    });

    describe('getResourceByRemoteId', () => {
        it.todo('add tests for getResourceByRemoteId');
    });

    describe('queryResourcesInDrive', () => {
        it.todo('add tests for queryResourcesInDrive');
    });

    describe('queryResourcesByParent', () => {
        it.todo('add tests for queryResourcesByParent');
    });

    describe('queryResourcesByParentPath', () => {
        it.todo('add tests for queryResourcesByParentPath');
    });

    describe('queryResourcesByPath', () => {
        it.todo('add tests for queryResourcesByPath');
    });

    describe('observeResourceByPath', () => {
        it.todo('add tests for observeResourceByPath');
    });

    describe('observeResourcesByParent', () => {
        it.todo('add tests for observeResourcesByParent');
    });

    describe('observeResourcesByParentPath', () => {
        it('=> observeResourcesByParentPath emits when a listed row is renamed in place', async () => {
            await DatabaseManager.init(['https://resource-observe-rename.example.com']);
            const {database, operator} =
                DatabaseManager.serverDatabases['https://resource-observe-rename.example.com']!;

            await operator.handleResources({
                resources: [{id: 'res-1', name: 'before.txt', path: '/before.txt', drive_id: 'drive-1'}],
                prepareRecordsOnly: false,
            });

            const emissions: string[][] = [];
            const subscription = observeResourcesByParentPath(database!, 'drive-1', '/').subscribe((records) => {
                emissions.push(records.map((r) => r.name ?? ''));
            });
            // Let the initial emission land.
            await new Promise((resolve) => setTimeout(resolve, 50));

            await operator.handleResources({
                resources: [{id: 'res-1', name: 'after.txt', path: '/after.txt', drive_id: 'drive-1'}],
                prepareRecordsOnly: false,
            });
            await new Promise((resolve) => setTimeout(resolve, 50));
            subscription.unsubscribe();

            expect(emissions).toContainEqual(['before.txt']);
            expect(emissions[emissions.length - 1]).toEqual(['after.txt']);
            await DatabaseManager.destroyServerDatabase('https://resource-observe-rename.example.com');
        });
    });

    describe('observeResourcesByPath', () => {
        it.todo('add tests for observeResourcesByPath');
    });

    describe('queryFavoriteResources', () => {
        it.todo('add tests for queryFavoriteResources');
    });

    describe('observeFavoriteResources', () => {
        it.todo('add tests for observeFavoriteResources');
    });

    describe('queryTrashResources', () => {
        it.todo('add tests for queryTrashResources');
    });

    describe('observeTrashResources', () => {
        it.todo('add tests for observeTrashResources');
    });

    describe('querySharedWithMeResources', () => {
        it.todo('add tests for querySharedWithMeResources');
    });

    describe('observeSharedWithMeResources', () => {
        /**
         * Shared-with-me rows are Graph jail items: the wrapper row carries
         * `remote_item` (the owner's item). The with-me screen observes exactly
         * those rows, so a share arriving or being revoked over SSE shows in the
         * open view without a reload (spec 22.4). Plain folder rows (written by
         * DAV listings, no remote item) must never match.
         */
        it('=> observeSharedWithMeResources emits only rows carrying a remote item, and re-emits on in-place change and destroy', async () => {
            await DatabaseManager.init(['https://resource-observe-shared-with-me.example.com']);
            const {database, operator} =
                DatabaseManager.serverDatabases['https://resource-observe-shared-with-me.example.com']!;

            const sharedItem = (hidden: boolean) => ({
                id: 'share-1',
                name: 'Shared folder',
                parentReference: {driveId: 'jail-drive', id: 'jail-root'},
                ...(hidden ? {'@UI.Hidden': true} : {}),
                remoteItem: {
                    id: 'owner-item-1',
                    name: 'Shared folder',
                    folder: {},
                    permissions: [{invitation: {invitedBy: {user: {id: 'owner-1', displayName: 'Owner'}}}}],
                },
            });

            await operator.handleResources({
                resources: [
                    {id: 'res-plain', name: 'plain.txt', path: '/plain.txt', drive_id: 'drive-1'},
                    sharedItem(false),
                ],
                prepareRecordsOnly: false,
            });

            const emissions: string[][] = [];
            const subscription = observeSharedWithMeResources(database!).subscribe((records) => {
                emissions.push(records.map((r) => r.name ?? ''));
            });
            await new Promise((resolve) => setTimeout(resolve, 50));

            expect(emissions[emissions.length - 1]).toEqual(['Shared folder']);

            // An in-place change to the jail row (here: hidden toggled server-side)
            // must re-emit even though the record set is unchanged.
            const countBefore = emissions.length;
            await operator.handleResources({resources: [sharedItem(true)], prepareRecordsOnly: false});
            await new Promise((resolve) => setTimeout(resolve, 50));
            expect(emissions.length).toBeGreaterThan(countBefore);

            // Revoking the share prunes the row; the open view empties.
            await database!.write(async () => {
                const record = await database!.get(MM_TABLES.SERVER.RESOURCE).find('share-1');
                await record.destroyPermanently();
            });
            await new Promise((resolve) => setTimeout(resolve, 50));
            subscription.unsubscribe();

            expect(emissions[emissions.length - 1]).toEqual([]);
            await DatabaseManager.destroyServerDatabase('https://resource-observe-shared-with-me.example.com');
        });
    });

    describe('isSharedByMeRow', () => {
        it.todo('add tests for isSharedByMeRow');
    });

    describe('querySharedByMeResources', () => {
        it.todo('add tests for querySharedByMeResources');
    });

    describe('observeSharedByMeResources', () => {
        /**
         * Outgoing shares are the owner's own items: fetchSharedByMe upserts them
         * into the same resource rows folder listings use, distinguished only by
         * the Graph `permissions` array (a WebDAV listing writes a permission
         * string instead). The with-others/via-link screens observe exactly the
         * rows `isSharedByMeRow` accepts, so a share arriving or being revoked
         * over SSE updates the open view without a reload (spec 22.4). Jail rows
         * (remote item set) must never match: their permissions are the sharer's.
         */
        it('=> observeSharedByMeResources emits only Graph-permission rows, and re-emits when permissions are cleared in place', async () => {
            await DatabaseManager.init(['https://resource-observe-shared-by-me.example.com']);
            const {database, operator} =
                DatabaseManager.serverDatabases['https://resource-observe-shared-by-me.example.com']!;

            const sharedItem = (permissions: unknown) => ({
                id: 'shared-1',
                name: 'shared.txt',
                path: '/shared.txt',
                drive_id: 'drive-2',
                permissions,
            });

            await operator.handleResources({
                resources: [
                    {id: 'res-plain', name: 'plain.txt', path: '/plain.txt', drive_id: 'drive-1', permissions: 'RGDNV'},
                    sharedItem([{id: 'p1', roles: ['role-viewer']}]),
                    {
                        id: 'jail-1',
                        name: 'jail.txt',
                        path: '/jail.txt',
                        drive_id: 'drive-3',
                        permissions: [{id: 'p2'}],
                        remoteItem: {id: 'owner-item-1', name: 'jail.txt'},
                    },
                ],
                prepareRecordsOnly: false,
            });

            const emissions: string[][] = [];
            const subscription = observeSharedByMeResources(database!).subscribe((records) => {
                emissions.push(records.filter(isSharedByMeRow).map((r) => r.name ?? ''));
            });
            await new Promise((resolve) => setTimeout(resolve, 50));

            expect(emissions[emissions.length - 1]).toEqual(['shared.txt']);

            // Revoking the last share clears the permissions relation in place
            // (fetchSharedByMe's unshare update); the row itself survives for its
            // folder listing, but the outgoing-shares views must empty.
            const countBefore = emissions.length;
            await operator.handleResources({resources: [sharedItem([])], prepareRecordsOnly: false});
            await new Promise((resolve) => setTimeout(resolve, 50));
            subscription.unsubscribe();

            expect(emissions.length).toBeGreaterThan(countBefore);
            expect(emissions[emissions.length - 1]).toEqual([]);
            await DatabaseManager.destroyServerDatabase('https://resource-observe-shared-by-me.example.com');
        });
    });

    describe('prepareResources', () => {
        it.todo('add tests for prepareResources');
    });
});
