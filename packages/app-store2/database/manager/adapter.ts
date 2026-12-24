import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';
import type {DatabaseAdapter} from '@nozbe/watermelondb/adapters/type';

import type {AdapterOptions, CloseableAdapter} from './adapter.types';

// Native (iOS/Android): WatermelonDB's JSI SQLite driver. Web: adapter.web.ts.
export function createAdapter({dbName, schema, migrations, migrationEvents}: AdapterOptions): DatabaseAdapter {
    const Adapter = SQLiteAdapter as unknown as typeof import('@nozbe/watermelondb/adapters/sqlite').default;
    return new Adapter({
        dbName,
        schema,
        migrations,
        migrationEvents,
        jsi: true,
    });
}

export function closeAdapterConnection(_adapter: CloseableAdapter): void {}
