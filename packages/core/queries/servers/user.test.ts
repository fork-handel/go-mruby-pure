// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MM_TABLES} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';

import TestHelper from '@test/test_helper';

import {firstValueFrom, take} from 'rxjs';

import {
    getUserById,
    observeGroupMembers,
    prepareDeleteUser,
    prepareUsers,
    queryAllUsers,
    queryUsersById,
    queryUsersByUsername,
} from '@plaatfm/core/queries/servers/user';

import type {Database} from '@nozbe/watermelondb';

describe('User Queries', () => {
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

    const seedUser = async (id = 'u1', username = 'alice', displayName = 'Alice') => {
        await operator.handleUsers({
            users: [TestHelper.fakeUser({id, onPremisesSamAccountName: username, displayName})],
            prepareRecordsOnly: false,
        });
        return getUserById(database, id);
    };

    describe('getUserById', () => {
        it('should get a user by id', async () => {
            await seedUser();

            const user = await getUserById(database, 'u1');

            expect(user?.onPremisesSamAccountName).toBe('alice');
        });

        it('should return undefined for a missing user id', async () => {
            expect(await getUserById(database, 'missing')).toBeUndefined();
        });
    });

    describe('prepareDeleteUser', () => {
        it('prepares the user, memberships, preferences, owned drives, and drive children for deletion', async () => {
            await seedUser('u1', 'alice');
            await operator.handleGroups({groups: [{id: 'g1', displayName: 'Group'}], prepareRecordsOnly: false});
            await operator.handleGroupMemberships({
                groupMemberships: [{group_id: 'g1', user_id: 'u1'}],
                prepareRecordsOnly: false,
            });
            await operator.handlePreferences({
                preferences: [{category: 'theme', name: 'theme', user_id: 'u1', value: 'dark'}],
                prepareRecordsOnly: false,
            });
            await operator.handleDrives({
                drives: [{id: 'drive-1', name: 'Personal', owner: {user: {id: 'u1'}}}],
                prepareRecordsOnly: false,
            });
            await operator.handleResources({
                resources: [{id: 'res-1', name: 'file.txt', parentReference: {driveId: 'drive-1', path: '/'}}],
                prepareRecordsOnly: false,
            });
            await operator.handleShares({
                shares: [{id: 'share-1', drive_id: 'drive-1', resource_id: 'res-1'}],
                prepareRecordsOnly: false,
            });
            await operator.handleResourceTags({
                resourceTags: [{resource_id: 'res-1', tag: 'tag-1'}],
                prepareRecordsOnly: false,
            });

            const user = await getUserById(database, 'u1');
            const records = await prepareDeleteUser(user!);

            // user + membership + preference + drive + resource + share + resource tag.
            expect(records).toHaveLength(7);

            await operator.batchRecords(records, 'prepareDeleteUser.test');
            const {DRIVE, GROUP_MEMBERSHIP, PREFERENCE, RESOURCE, RESOURCE_TAG, SHARE, USER} = MM_TABLES.SERVER;
            expect(await database.get(USER).query().fetchCount()).toBe(0);
            expect(await database.get(GROUP_MEMBERSHIP).query().fetchCount()).toBe(0);
            expect(await database.get(PREFERENCE).query().fetchCount()).toBe(0);
            expect(await database.get(DRIVE).query().fetchCount()).toBe(0);
            expect(await database.get(RESOURCE).query().fetchCount()).toBe(0);
            expect(await database.get(SHARE).query().fetchCount()).toBe(0);
            expect(await database.get(RESOURCE_TAG).query().fetchCount()).toBe(0);
        });

        it('returns an empty array on error', async () => {
            expect(await prepareDeleteUser(null as never)).toEqual([]);
        });
    });

    describe('observeUser', () => {
        it.todo('add tests for observeUser');
    });

    describe('getCurrentUser', () => {
        it.todo('add tests for getCurrentUser');
    });

    describe('observeCurrentUser', () => {
        it.todo('add tests for observeCurrentUser');
    });

    describe('queryAllUsers', () => {
        it('should query all users', async () => {
            await seedUser('u1', 'alice');
            await seedUser('u2', 'bob');

            const users = await queryAllUsers(database).fetch();

            expect(users.map((u) => u.id).sort()).toEqual(['u1', 'u2']);
        });
    });

    describe('observeAllUsers', () => {
        it.todo('add tests for observeAllUsers');
    });

    describe('queryUsersById', () => {
        it('should query users by id', async () => {
            await seedUser('u1', 'alice');
            await seedUser('u2', 'bob');

            const users = await queryUsersById(database, ['u2']).fetch();

            expect(users.map((u) => u.id)).toEqual(['u2']);
        });
    });

    describe('queryUsersByUsername', () => {
        it('should query users by username', async () => {
            await seedUser('u1', 'alice');
            await seedUser('u2', 'bob');

            const users = await queryUsersByUsername(database, ['bob']).fetch();

            expect(users.map((u) => u.id)).toEqual(['u2']);
        });
    });

    describe('prepareUsers', () => {
        it('should prepare user records without persisting them', async () => {
            const prepared = await prepareUsers(operator, [
                {id: 'u1', onPremisesSamAccountName: 'alice', displayName: 'Alice'},
            ]);

            expect(prepared).toHaveLength(1);
            expect(prepared[0].onPremisesSamAccountName).toBe('alice');
            expect(await queryAllUsers(database).fetch()).toHaveLength(0);
        });
    });

    describe('queryUsersLike', () => {
        it.todo('add tests for queryUsersLike');
    });

    describe('observeGroupMembers', () => {
        it('should emit only the users holding a membership in the group', async () => {
            await seedUser('u1', 'alice', 'Alice');
            await seedUser('u2', 'bob', 'Bob');
            await operator.handleGroupMemberships({
                groupMemberships: [{group_id: 'g1', user_id: 'u1'}],
                prepareRecordsOnly: false,
            });

            const members = await firstValueFrom(observeGroupMembers(database, 'g1').pipe(take(1)));

            expect(members.map((u) => u.id)).toEqual(['u1']);
        });
    });

    describe('observeUserIsGroupMember', () => {
        it.todo('add tests for observeUserIsGroupMember');
    });
});
