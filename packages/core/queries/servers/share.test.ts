// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import DatabaseManager from '@plaatfm/core/database/manager';

import TestHelper from '@test/test_helper';

import {firstValueFrom, take} from 'rxjs';

import {
    getShareById,
    observeSharesForResourceForServer,
    prepareShares,
    querySharesForDrive,
    querySharesForResource,
    shareToPermission,
} from '@plaatfm/core/queries/servers/share';

import type {Database} from '@nozbe/watermelondb';

describe('Share Queries', () => {
    let database: Database;

    let operator: ServerDataOperator;
    const serverUrl = 'baseHandler.test.com';

    beforeEach(async () => {
        await DatabaseManager.init([serverUrl]);
        ({database, operator} = DatabaseManager.serverDatabases[serverUrl]!);
    });

    afterEach(async () => {
        await DatabaseManager.destroyServerDatabase(serverUrl);
    });

    const seedShare = async (id = 'p1', resourceId = 'r1', driveId = 'd1') => {
        await operator.handleShares({
            shares: [TestHelper.fakeShare({id, resource_id: resourceId, drive_id: driveId, roles: ['viewer']})],
            prepareRecordsOnly: false,
        });
        return getShareById(database, id);
    };

    describe('getShareById', () => {
        it('should get a share by id', async () => {
            await seedShare();

            const share = await getShareById(database, 'p1');

            expect(share?.resourceId).toBe('r1');
        });

        it('should return undefined for a missing share id', async () => {
            expect(await getShareById(database, 'missing')).toBeUndefined();
        });
    });

    describe('observeShare', () => {
        it.todo('add tests for observeShare');
    });

    describe('querySharesForResource', () => {
        it('should query shares for a resource', async () => {
            await seedShare('p1', 'r1');
            await seedShare('p2', 'r2');

            const shares = await querySharesForResource(database, 'r1').fetch();

            expect(shares.map((s) => s.id)).toEqual(['p1']);
        });
    });

    describe('observeSharesForResource', () => {
        it.todo('add tests for observeSharesForResource');
    });

    describe('querySharesForDrive', () => {
        it('should query shares for a drive', async () => {
            await seedShare('p1', 'r1', 'd1');
            await seedShare('p2', 'r2', 'd2');

            const shares = await querySharesForDrive(database, 'd1').fetch();

            expect(shares.map((s) => s.id)).toEqual(['p1']);
        });
    });

    describe('observeSharesForDrive', () => {
        it.todo('add tests for observeSharesForDrive');
    });

    describe('observeSharesForResourceForServer', () => {
        it('should emit the shares for a resource resolved by server url', async () => {
            await seedShare();

            const shares = await firstValueFrom(observeSharesForResourceForServer(serverUrl, 'r1').pipe(take(1)));

            expect(shares.map((s) => s.id)).toEqual(['p1']);
        });
    });

    describe('shareToPermission', () => {
        it('should convert a share to a permission', async () => {
            const share = await seedShare();

            const permission = shareToPermission(share!);

            expect(permission.id).toBe('p1');
            expect(permission.roles).toEqual(['viewer']);
        });
    });

    describe('prepareShares', () => {
        it('should prepare share records without persisting them', async () => {
            const prepared = await prepareShares(operator, [
                {id: 'p1', resource_id: 'r1', drive_id: 'd1', roles: ['viewer']},
            ]);

            expect(prepared).toHaveLength(1);
            expect(prepared[0].resourceId).toBe('r1');
            expect(await querySharesForResource(database, 'r1').fetch()).toHaveLength(0);
        });
    });
});
