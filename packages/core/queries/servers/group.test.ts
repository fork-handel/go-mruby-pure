// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import DatabaseManager from '@plaatfm/core/database/manager';

import TestHelper from '@test/test_helper';

import {getGroupById, observeGroups, prepareDeleteGroup, queryGroupsByName} from '@plaatfm/core/queries/servers/group';

import type {Database} from '@nozbe/watermelondb';

describe('Group Queries', () => {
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

    const seedGroup = async (id = 'g1', displayName = 'G1') => {
        await operator.handleGroups({groups: [TestHelper.fakeGroup({id, displayName})], prepareRecordsOnly: false});
        return getGroupById(database, id);
    };

    describe('getGroupById', () => {
        it('should get a group by id', async () => {
            await seedGroup();

            const group = await getGroupById(database, 'g1');

            expect(group?.displayName).toBe('G1');
        });

        it('should return undefined for a missing group id', async () => {
            expect(await getGroupById(database, 'missing')).toBeUndefined();
        });
    });

    describe('observeGroup', () => {
        it.todo('add tests for observeGroup');
    });

    describe('queryGroupsByName', () => {
        it('should query groups by name', async () => {
            await seedGroup('g1', 'Alpha');
            await seedGroup('g2', 'Beta');

            const groups = await queryGroupsByName(database, 'Alp').fetch();

            expect(groups.map((g) => g.id)).toEqual(['g1']);
        });
    });

    describe('queryGroupsByNames', () => {
        it.todo('add tests for queryGroupsByNames');
    });

    describe('queryAllGroups', () => {
        it.todo('add tests for queryAllGroups');
    });

    describe('observeGroups', () => {
        it('observeGroups emits when a group is renamed in place', async () => {
            await seedGroup('g1', 'Before');

            const emissions: string[][] = [];
            const subscription = observeGroups(database).subscribe((groups) => {
                emissions.push(groups.map((g) => g.displayName ?? ''));
            });
            try {
                // In-place update of the same record (what a rename does):
                // plain Query.observe() would not re-emit here.
                await operator.handleGroups({groups: [{id: 'g1', displayName: 'After'}], prepareRecordsOnly: false});

                const deadline = Date.now() + 5000;
                while (!emissions.some((names) => names.includes('After')) && Date.now() < deadline) {
                    await new Promise((resolve) => setTimeout(resolve, 20));
                }
                expect(emissions).toContainEqual(['After']);
            } finally {
                subscription.unsubscribe();
            }
        });
    });

    describe('queryGroupMembershipForMember', () => {
        it.todo('add tests for queryGroupMembershipForMember');
    });

    describe('queryGroupMembershipForGroup', () => {
        it.todo('add tests for queryGroupMembershipForGroup');
    });

    describe('deleteGroupMembershipById', () => {
        it.todo('add tests for deleteGroupMembershipById');
    });

    describe('prepareGroups', () => {
        it.todo('add tests for prepareGroups');
    });

    describe('prepareDeleteGroup', () => {
        it('should prepare delete records for group and related entities', async () => {
            const group = await seedGroup();
            await operator.handleGroupMemberships({
                groupMemberships: [{group_id: 'g1', user_id: 'u1'}],
                prepareRecordsOnly: false,
            });

            const records = await prepareDeleteGroup(group!);

            // The group and its membership.
            expect(records.length).toBe(2);
        });

        it('should handle failed relation fetches', async () => {
            const group = await seedGroup();

            const records = await prepareDeleteGroup(group!);

            expect(records.length).toBe(1); // Just the group record
        });

        it('should return empty array on error', async () => {
            const records = await prepareDeleteGroup(null as never);

            expect(records).toEqual([]);
        });
    });

    describe('prepareGroupMemberships', () => {
        it.todo('add tests for prepareGroupMemberships');
    });
});
