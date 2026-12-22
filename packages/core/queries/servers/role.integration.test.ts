import {filter, firstValueFrom, take} from 'rxjs';
import DatabaseManager from '@plaatfm/core/database/manager';

import {MM_TABLES, SYSTEM_IDENTIFIERS} from '@plaatfm/core/constants/database';
import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import TestHelper from '@test/test_helper';
import {observeHasPermission, observeMyPermissions} from '@plaatfm/core/queries/servers/role';

import type {Database} from '@nozbe/watermelondb';

jest.setTimeout(30000);

describe('role queries against the database', () => {
    let database: Database;
    let operator: ServerDataOperator;

    const serverUrl = 'https://role-integration.example.com';

    beforeAll(async () => {
        await DatabaseManager.init([serverUrl]);
        ({database, operator} = DatabaseManager.serverDatabases[serverUrl]!);

        await operator.handleSystem({
            systems: [{id: SYSTEM_IDENTIFIERS.CURRENT_USER_ID, value: 'u1'}],
            prepareRecordsOnly: false,
        });
        await database.write(async () => {
            await database.get(MM_TABLES.SERVER.USER).create((u: any) => {
                u._raw.id = 'u1';
                u.remoteId = 'u1';
                u.displayName = 'Admin';
                u.roles = 'admin';
                u.rawJson = '{}';
                u.lastFetchedAt = Date.now();
            });
        });
        await operator.handleRole({
            roles: [{name: 'admin', permissions: ['read-all:Setting', 'update-all:Setting']}],
            prepareRecordsOnly: false,
        });
    });

    afterAll(async () => {
        await DatabaseManager.destroyServerDatabase(serverUrl);
    });

    it('reads the permissions of the user roles', async () => {
        const permissions = await firstValueFrom(
            observeMyPermissions(database).pipe(
                filter((r) => r.length > 0),
                take(1),
            ),
        );
        expect(permissions).toEqual(['read-all:Setting', 'update-all:Setting']);
    });

    it('answers hasPermission from the Role records', async () => {
        const allowed = await firstValueFrom(
            observeHasPermission(database, 'read-all:Setting').pipe(filter(Boolean), take(1)),
        );
        expect(allowed).toBe(true);
    });
});
