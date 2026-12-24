import {deepEqual, equal, strictEqual} from 'node:assert/strict';

import {Q} from '@nozbe/watermelondb';
import type VikunjaBucketModel from '@/database/models/bucket';
import {MM_TABLES} from '@/constants/database';
import {queryDatabase} from '@/tests/query_database';
import {firstValueFrom, of} from 'rxjs';

import {getBucketById, observeBucketsInView, prepareDeleteBucket, queryBucketsInView} from './bucket';

Deno.test('Bucket Queries', async (t) => {
    const row = {id: '7'} as VikunjaBucketModel;

    await t.step('getBucketById', async (t) => {
        await t.step('finds a bucket and returns undefined for a missing id', async () => {
            const {database, state} = queryDatabase([row]);
            strictEqual(await getBucketById(database, '7'), row);
            equal(state.table, MM_TABLES.SERVER.BUCKET);
            equal(state.foundId, '7');
            equal(await getBucketById(database, 'missing'), undefined);
        });
    });

    await t.step('queryBucketsInView', async (t) => {
        await t.step('filters by numeric view id and orders by position', () => {
            const {database, query, state} = queryDatabase([row]);
            strictEqual(queryBucketsInView(database, '12'), query);
            equal(state.table, MM_TABLES.SERVER.BUCKET);
            deepEqual(state.clauses, [Q.where('project_view_id', 12), Q.sortBy('position', Q.asc)]);
        });
    });

    await t.step('observeBucketsInView', async (t) => {
        await t.step('observes changes to the displayed bucket fields', async () => {
            const {database, state} = queryDatabase([row]);
            deepEqual(await firstValueFrom(observeBucketsInView(database, '12')), [row]);
            deepEqual(state.columns, ['title', 'position', 'count', 'limit_count']);
        });
    });

    await t.step('prepareDeleteBucket', async (t) => {
        await t.step('prepares the bucket for permanent deletion', async () => {
            const prepared = {id: 'prepared'} as VikunjaBucketModel;
            const bucket = {
                prepareDestroyPermanently: () => prepared,
            } as unknown as VikunjaBucketModel;
            deepEqual(await prepareDeleteBucket(bucket), [prepared]);
        });
    });
});
