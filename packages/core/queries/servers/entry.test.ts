// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import DatabaseManager from '@plaatfm/core/database/manager';
import TestHelper from '@test/test_helper';
import {prepareEntryModelsForDeletion} from '@plaatfm/core/queries/servers/entry';

import type {Database} from '@nozbe/watermelondb';

describe('Entry Queries', () => {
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

    describe('prepareEntryModelsForDeletion', () => {
        it('should prepare models for deletion with group data', async () => {
            await operator.handleGroups({
                groups: [{id: 'g1', displayName: 'G1'}],
                prepareRecordsOnly: false,
            });
            await operator.handleGroupMemberships({
                groupMemberships: [{group_id: 'g1', user_id: 'u1'}],
                prepareRecordsOnly: false,
            });

            const promises = await prepareEntryModelsForDeletion({
                operator,
                groups: [{id: 'g2', displayName: 'G2'}] as never,
                groupsFetchComplete: true,
            });

            expect(promises.length).toBeGreaterThan(0);
            const results = await Promise.all(promises);
            // The stale group and its membership.
            expect(results[0].length).toBe(2);
        });

        it('should delete every stored group when a successful fetch returns none', async () => {
            await operator.handleGroups({
                groups: [{id: 'g1', displayName: 'G1'}],
                prepareRecordsOnly: false,
            });

            const promises = await prepareEntryModelsForDeletion({
                operator,
                groups: [],
                groupsFetchComplete: true,
            });

            expect(promises.length).toBeGreaterThan(0);
            const results = await Promise.all(promises);
            expect(results[0].length).toBe(1);
        });

        it('should not delete any group when the fetch was incomplete', async () => {
            await operator.handleGroups({
                groups: [{id: 'g1', displayName: 'G1'}],
                prepareRecordsOnly: false,
            });

            const promises = await prepareEntryModelsForDeletion({
                operator,
                groups: [],
                groupsFetchComplete: false,
            });

            expect(promises).toHaveLength(0);
        });
    });
});
