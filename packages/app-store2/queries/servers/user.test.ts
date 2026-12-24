import {deepEqual, equal, strictEqual} from 'node:assert/strict';

import {Q} from '@nozbe/watermelondb';
import type VikunjaUserModel from '@/database/models/user';
import {MM_TABLES} from '@/constants/database';
import {queryDatabase} from '@/tests/query_database';
import {firstValueFrom, of} from 'rxjs';

import {getUserById, observeUser, observeUsers, prepareDeleteUser, queryAllUsers, queryUsersByIds} from './user';

Deno.test('User Queries', async (t) => {
    const row = {id: '7', observe: () => of({id: '7'})} as VikunjaUserModel;

    await t.step('getUserById', async (t) => {
        await t.step('finds a user and returns undefined for a missing id', async () => {
            const {database, state} = queryDatabase([row]);
            strictEqual(await getUserById(database, '7'), row);
            equal(state.table, MM_TABLES.SERVER.USER);
            equal(await getUserById(database, 'missing'), undefined);
        });
    });

    await t.step('observeUser', async (t) => {
        await t.step('observes the row after finding it', async () => {
            const {database, state} = queryDatabase([row]);
            deepEqual(await firstValueFrom(observeUser(database, '7')), {id: '7'});
            deepEqual(state.clauses, [Q.where('id', '7'), Q.take(1)]);
        });
        await t.step('emits undefined when no row exists', async () => {
            const {database} = queryDatabase<VikunjaUserModel>([]);
            equal(await firstValueFrom(observeUser(database, 'missing')), undefined);
        });
    });

    await t.step('queryAllUsers', async (t) => {
        await t.step('orders users by username', () => {
            const {database, query, state} = queryDatabase([row]);
            strictEqual(queryAllUsers(database), query);
            deepEqual(state.clauses, [Q.sortBy('username', Q.asc)]);
        });
    });

    await t.step('observeUsers', async (t) => {
        await t.step('observes displayed user fields', async () => {
            const {database, state} = queryDatabase([row]);
            deepEqual(await firstValueFrom(observeUsers(database)), [row]);
            deepEqual(state.columns, ['username', 'name', 'email']);
        });
    });

    await t.step('queryUsersByIds', async (t) => {
        await t.step('matches only the requested ids', () => {
            const {database, query, state} = queryDatabase([row]);
            strictEqual(queryUsersByIds(database, ['7', '8']), query);
            deepEqual(state.clauses, [Q.where('id', Q.oneOf(['7', '8']))]);
        });
    });

    await t.step('prepareDeleteUser', async (t) => {
        await t.step('prepares the user for permanent deletion', async () => {
            const prepared = {id: 'prepared'} as VikunjaUserModel;
            const user = {
                prepareDestroyPermanently: () => prepared,
            } as unknown as VikunjaUserModel;
            deepEqual(await prepareDeleteUser(user), [prepared]);
        });
    });
});
