// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import DatabaseManager from '@plaatfm/core/database/manager';

import TestHelper from '@test/test_helper';

import {getApplicationById, prepareApplications, queryAllApplications} from '@plaatfm/core/queries/servers/application';

import type {Database} from '@nozbe/watermelondb';

describe('Application Queries', () => {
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

    const seedApplication = async (id = 'a1', displayName = 'App One') => {
        await operator.handleApplications({
            applications: [TestHelper.fakeApplication({id, displayName})],
            prepareRecordsOnly: false,
        });
        return getApplicationById(database, id);
    };

    describe('getApplicationById', () => {
        it('should get an application by id', async () => {
            await seedApplication();

            const application = await getApplicationById(database, 'a1');

            expect(application?.displayName).toBe('App One');
        });

        it('should return undefined for a missing application id', async () => {
            expect(await getApplicationById(database, 'missing')).toBeUndefined();
        });
    });

    describe('observeApplication', () => {
        it.todo('add tests for observeApplication');
    });

    describe('queryAllApplications', () => {
        it('should query all applications sorted by display name', async () => {
            await seedApplication('a1', 'Zeta');
            await seedApplication('a2', 'Alpha');

            const applications = await queryAllApplications(database).fetch();

            expect(applications.map((a) => a.id)).toEqual(['a2', 'a1']);
        });
    });

    describe('observeAllApplications', () => {
        it.todo('add tests for observeAllApplications');
    });

    describe('prepareApplications', () => {
        it('should prepare application records without persisting them', async () => {
            const prepared = await prepareApplications(operator, [{id: 'a1', displayName: 'App One'}]);

            expect(prepared).toHaveLength(1);
            expect(prepared[0].displayName).toBe('App One');
            expect(await queryAllApplications(database).fetch()).toHaveLength(0);
        });
    });
});
