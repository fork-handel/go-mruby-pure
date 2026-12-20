import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';

import type {AdapterOptions, CloseableAdapter} from '@/database/manager/adapter.types';
import type {DatabaseAdapter} from '@nozbe/watermelondb/adapters/type';

// Native (iOS/Android): JSI SQLite. Metro resolves `adapter.web.ts` for web,
// because the SQLite adapter's non-native dispatcher is the Node backend
// (`better-sqlite3`) and cannot be bundled for the browser.
export function createAdapter({dbName, schema, migrations, migrationEvents}: AdapterOptions): DatabaseAdapter {
    return new SQLiteAdapter({dbName, schema, migrations, migrationEvents, jsi: true});
}

// Native SQLite files can be unlinked while the connection is open, so there
// is no connection to close before deleting a database. The web adapter
// (`adapter.web.ts`) implements the IndexedDB version.
export function closeAdapterConnection(_adapter: CloseableAdapter): void {}
