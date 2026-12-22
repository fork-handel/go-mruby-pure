import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';

import {closeWebDatabase} from '@plaatfm/core/database/sqlite-web/Database';

import type {AdapterOptions, CloseableAdapter} from '@plaatfm/core/database/manager/adapter.types';
import type {DatabaseAdapter} from '@nozbe/watermelondb/adapters/type';

// Web: WatermelonDB's JS SQLite driver (the one it runs under Node), whose
// better-sqlite3 backend metro.config.js swaps for expo-sqlite's wasm build
// (src/database/sqlite-web/Database.web.ts). Native: adapter.ts.
export function createAdapter({dbName, schema, migrations, migrationEvents}: AdapterOptions): DatabaseAdapter {
    return new SQLiteAdapter({
        // The JS driver resolves a relative name against process.cwd(),
        // which the browser does not have.
        dbName: dbName.startsWith('/') ? dbName : `/${dbName}`,
        schema,
        migrations,
        migrationEvents,
        jsi: false,
    });
}

// expo-sqlite refuses to delete an open database, so close it first.
export function closeAdapterConnection(adapter: CloseableAdapter): void {
    const underlying = 'underlyingAdapter' in adapter ? adapter.underlyingAdapter : adapter;
    const dbName = (underlying as {dbName?: string}).dbName;
    if (dbName) {
        closeWebDatabase(dbName);
    }
}
