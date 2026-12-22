import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';

import type {AdapterOptions, CloseableAdapter} from '@plaatfm/core/database/manager/adapter.types';
import type {DatabaseAdapter} from '@nozbe/watermelondb/adapters/type';

// Native (iOS/Android): WatermelonDB's JSI SQLite driver. Web: adapter.web.ts.
export function createAdapter({dbName, schema, migrations, migrationEvents}: AdapterOptions): DatabaseAdapter {
    return new SQLiteAdapter({dbName, schema, migrations, migrationEvents, jsi: true});
}

// Native SQLite files can be unlinked while the connection is open, so there
// is no connection to close before deleting a database.
export function closeAdapterConnection(_adapter: CloseableAdapter): void {}
