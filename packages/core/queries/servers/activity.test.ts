import {of as of$} from 'rxjs';

import {observeActivities} from '@plaatfm/core/queries/servers/activity';

import type {Database} from '@nozbe/watermelondb';

describe('Activity Queries', () => {
    describe('getActivityById', () => {
        it.todo('add tests for getActivityById');
    });

    describe('observeActivity', () => {
        it.todo('add tests for observeActivity');
    });

    describe('queryAllActivities', () => {
        it.todo('add tests for queryAllActivities');
    });

    describe('observeActivities', () => {
        it('observes only the columns the activity UI renders', () => {
            const observeWithColumns = jest.fn(() => of$([]));
            const database = {
                get: () => ({
                    query: () => ({observeWithColumns}),
                }),
            } as unknown as Database;

            observeActivities(database).subscribe();

            expect(observeWithColumns).toHaveBeenCalledWith(['activity_id', 'times', 'template', 'last_fetched_at']);
        });
    });

    describe('observeActivitiesForServer', () => {
        it.todo('add tests for observeActivitiesForServer');
    });

    describe('prepareActivities', () => {
        it.todo('add tests for prepareActivities');
    });
});
