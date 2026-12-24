import {deepEqual, equal, strictEqual} from 'node:assert/strict';

import {Q} from '@nozbe/watermelondb';
import type VikunjaProjectViewModel from '@/database/models/project_view';
import {MM_TABLES} from '@/constants/database';
import {queryDatabase} from '@/tests/query_database';
import {firstValueFrom, of} from 'rxjs';

import {
    getProjectViewById,
    observeProjectView,
    observeViewsInProject,
    prepareDeleteProjectView,
    queryListViewInProject,
    queryViewsInProject,
} from './project_view';

Deno.test('Project View Queries', async (t) => {
    const row = {
        id: '7',
        observe: () => of({id: '7'}),
    } as VikunjaProjectViewModel;

    await t.step('getProjectViewById', async (t) => {
        await t.step('finds a view and returns undefined for a missing id', async () => {
            const {database, state} = queryDatabase([row]);
            strictEqual(await getProjectViewById(database, '7'), row);
            equal(state.table, MM_TABLES.SERVER.PROJECT_VIEW);
            equal(await getProjectViewById(database, 'missing'), undefined);
        });
    });

    await t.step('observeProjectView', async (t) => {
        await t.step('observes the row after finding it', async () => {
            const {database, state} = queryDatabase([row]);
            deepEqual(await firstValueFrom(observeProjectView(database, '7')), {
                id: '7',
            });
            deepEqual(state.clauses, [Q.where('id', '7'), Q.take(1)]);
        });
        await t.step('emits undefined when no row exists', async () => {
            const {database} = queryDatabase<VikunjaProjectViewModel>([]);
            equal(await firstValueFrom(observeProjectView(database, 'missing')), undefined);
        });
    });

    await t.step('queryViewsInProject', async (t) => {
        await t.step('filters by project and orders by position', () => {
            const {database, query, state} = queryDatabase([row]);
            strictEqual(queryViewsInProject(database, '12'), query);
            deepEqual(state.clauses, [Q.where('project_id', 12), Q.sortBy('position', Q.asc)]);
        });
    });

    await t.step('observeViewsInProject', async (t) => {
        await t.step('observes fields used to display views', async () => {
            const {database, state} = queryDatabase([row]);
            deepEqual(await firstValueFrom(observeViewsInProject(database, '12')), [row]);
            deepEqual(state.columns, ['title', 'view_kind', 'position', 'default_bucket_id', 'done_bucket_id']);
        });
    });

    await t.step('queryListViewInProject', async (t) => {
        await t.step('selects one list view in the project', () => {
            const {database, query, state} = queryDatabase([row]);
            strictEqual(queryListViewInProject(database, '12'), query);
            deepEqual(state.clauses, [Q.where('project_id', 12), Q.where('view_kind', 'list'), Q.take(1)]);
        });
    });

    await t.step('prepareDeleteProjectView', async (t) => {
        await t.step('prepares the view for permanent deletion', async () => {
            const prepared = {id: 'prepared'} as VikunjaProjectViewModel;
            const view = {
                prepareDestroyPermanently: () => prepared,
            } as unknown as VikunjaProjectViewModel;
            deepEqual(await prepareDeleteProjectView(view), [prepared]);
        });
    });
});
