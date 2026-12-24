import type {Database, Model, Query} from '@nozbe/watermelondb';
import {of} from 'rxjs';

/** A query boundary that records the clauses sent to WatermelonDB. */
export function queryDatabase<M extends Model>(rows: M[]) {
    const state: {
        table?: string;
        clauses: unknown[];
        columns?: string[];
        foundId?: string;
    } = {clauses: []};
    const query = {
        observe: () => of(rows),
        observeWithColumns: (columns: string[]) => {
            state.columns = columns;
            return of(rows);
        },
    } as unknown as Query<M>;
    const database = {
        get: (table: string) => {
            state.table = table;
            return {
                find: async (id: string) => {
                    state.foundId = id;
                    const row = rows.find((item) => item.id === id);
                    if (!row) throw new Error('Record not found');
                    return row;
                },
                query: (...clauses: unknown[]) => {
                    state.clauses = clauses;
                    return query;
                },
            };
        },
    } as unknown as Database;
    return {database, query, state};
}
