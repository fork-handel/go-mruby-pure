import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';
import type {DatabaseAdapter} from '@nozbe/watermelondb/adapters/type';

import {closeWebDatabase} from '@/database/sqlite-web/Database';

import type {AdapterOptions, CloseableAdapter} from './adapter.types';

// Web: WatermelonDB's JS SQLite driver backed by expo-sqlite wasm (database/sqlite-web/Database.web.ts).
export function createAdapter({dbName, schema, migrations, migrationEvents}: AdapterOptions): DatabaseAdapter {
    const Adapter = SQLiteAdapter as unknown as typeof import('@nozbe/watermelondb/adapters/sqlite').default;
    return new Adapter({
        dbName: dbName.startsWith('/') ? dbName : `/${dbName}`,
        schema,
        migrations,
        migrationEvents,
        jsi: false,
    });
}

export function closeAdapterConnection(adapter: CloseableAdapter): void {
    const underlying = 'underlyingAdapter' in adapter ? adapter.underlyingAdapter : adapter;
    const dbName = (underlying as {dbName?: string}).dbName;
    if (dbName) {
        closeWebDatabase(dbName);
    }
}
