import {Subject} from 'rxjs';
import DatabaseManager from '@plaatfm/core/database/manager';

import {MM_TABLES} from '@plaatfm/core/constants/database';

import TestHelper from '@test/test_helper';

import {getTagById, observeTagNames, prepareDeleteTag} from '@plaatfm/core/queries/servers/tag';

import type {Database} from '@nozbe/watermelondb';

const tags = new Subject<{tag: string}[]>();

const database = {
    get: () => ({
        query: () => ({
            observeWithColumns: () => tags.asObservable(),
        }),
    }),
} as unknown as Database;

describe('Tag Queries', () => {
    describe('getTagById', () => {
        it.todo('add tests for getTagById');
    });

    describe('prepareDeleteTag', () => {
        it('prepares the tag and only the resource tags using it for deletion', async () => {
            await DatabaseManager.init(['https://prepare-delete-tag.example.com']);
            const {database, operator} = DatabaseManager.serverDatabases['https://prepare-delete-tag.example.com']!;

            await operator.handleTags({
                tags: [{id: 'work', tag: 'work'}],
                prepareRecordsOnly: false,
            });
            await operator.handleResourceTags({
                resourceTags: [
                    {resource_id: 'res-1', tag: 'work'},
                    {resource_id: 'res-2', tag: 'home'},
                ],
                prepareRecordsOnly: false,
            });

            const tag = await getTagById(database, 'work');
            const records = await prepareDeleteTag(tag!);

            expect(records).toHaveLength(2);

            await operator.batchRecords(records, 'prepareDeleteTag.test');
            const {TAG, RESOURCE_TAG} = MM_TABLES.SERVER;
            expect(await database.get(TAG).query().fetchCount()).toBe(0);
            expect(await database.get(RESOURCE_TAG).query().fetchCount()).toBe(1);
            await DatabaseManager.destroyServerDatabase('https://prepare-delete-tag.example.com');
        });

        it('returns an empty array on error', async () => {
            expect(await prepareDeleteTag(null as never)).toEqual([]);
        });
    });

    describe('queryAllTags', () => {
        it.todo('add tests for queryAllTags');
    });

    describe('observeAllTags', () => {
        it.todo('add tests for observeAllTags');
    });

    describe('observeTagNames', () => {
        it('does not emit a new name array for an unchanged tag collection', () => {
            const seen: string[][] = [];
            const sub = observeTagNames(database).subscribe((names) => seen.push(names));

            tags.next([{tag: 'work'}, {tag: 'home'}]);
            tags.next([{tag: 'work'}, {tag: 'home'}]);

            expect(seen).toEqual([['work', 'home']]);

            tags.next([{tag: 'work'}, {tag: 'home'}, {tag: 'urgent'}]);

            expect(seen).toEqual([
                ['work', 'home'],
                ['work', 'home', 'urgent'],
            ]);

            sub.unsubscribe();
        });
    });

    describe('queryResourceTagsForResource', () => {
        it.todo('add tests for queryResourceTagsForResource');
    });

    describe('queryResourceTagsForTag', () => {
        it.todo('add tests for queryResourceTagsForTag');
    });

    describe('prepareTags', () => {
        it.todo('add tests for prepareTags');
    });

    describe('prepareResourceTags', () => {
        it.todo('add tests for prepareResourceTags');
    });
});
