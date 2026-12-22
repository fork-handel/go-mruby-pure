import {firstValueFrom} from 'rxjs';

import {SYSTEM_IDENTIFIERS} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';
import {EMPTY_SERVER_APPS, getServerApps, observeServerApps, type ServerApps} from '@plaatfm/core/queries/servers/apps';

describe('Apps Queries', () => {
    const serverUrl = 'apps.queries.test.com';

    let database: ReturnType<typeof DatabaseManager.getServerDatabaseAndOperator>['database'];
    let operator: ReturnType<typeof DatabaseManager.getServerDatabaseAndOperator>['operator'];

    const apps: ServerApps = {
        regularApps: [{id: 'tasks', url: '/apps/tasks/'}],
        manifests: {tasks: {appInfo: {id: 'tasks', name: 'Tasks'}}},
        mimeTypes: [],
    };

    beforeEach(async () => {
        await DatabaseManager.init([serverUrl]);
        ({database, operator} = DatabaseManager.serverDatabases[serverUrl]!);
    });

    afterEach(async () => {
        await DatabaseManager.destroyServerDatabase(serverUrl);
    });

    describe('getServerApps', () => {
        it('is empty before the server has answered', async () => {
            expect(await getServerApps(database)).toEqual(EMPTY_SERVER_APPS);
        });

        it('returns what was stored', async () => {
            await operator.handleSystem({systems: [{id: SYSTEM_IDENTIFIERS.APPS, value: apps}], prepareRecordsOnly: false});

            expect(await getServerApps(database)).toEqual(apps);
        });
    });

    describe('observeServerApps', () => {
        it('emits the stored apps', async () => {
            await operator.handleSystem({systems: [{id: SYSTEM_IDENTIFIERS.APPS, value: apps}], prepareRecordsOnly: false});

            expect(await firstValueFrom(observeServerApps(database))).toEqual(apps);
        });
    });
});
