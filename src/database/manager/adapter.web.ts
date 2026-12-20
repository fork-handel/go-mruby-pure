import LokiJSAdapter from '@nozbe/watermelondb/adapters/lokijs';

import {showErrorMessage} from '@/store/messages_store';
import {logError, logWarning} from '@/utils/log';

import type {AdapterOptions, CloseableAdapter} from '@/database/manager/adapter.types';
import type {DatabaseAdapter} from '@nozbe/watermelondb/adapters/type';

type LokiPersistenceAdapter = {
    idb?: IDBDatabase | null;
};

type LokiInternals = {
    autosaveDisable?: () => void;
    persistenceAdapter?: LokiPersistenceAdapter;
};

// Web: LokiJS persisted to IndexedDB. See adapter.ts for why SQLite is native-only.
export function createAdapter({dbName, schema, migrations, migrationEvents}: AdapterOptions): DatabaseAdapter {
    return new LokiJSAdapter({
        dbName,
        schema,
        migrations,
        useWebWorker: false,
        useIncrementalIndexedDB: true,

        // Loki reports opening and migrating through this one callback. It is the
        // web counterpart of the SQLite adapter's `migrationEvents.onError`, which
        // DatabaseManager uses to start recovery.
        onSetUpError: migrationEvents?.onError,

        // The browser is out of disk space: this session keeps working from
        // memory, but nothing more is saved.
        onQuotaExceededError: (error) => {
            logError('database storage quota exceeded', dbName, error);
            showErrorMessage({
                title: 'Your browser is out of storage space',
                desc: 'Free up some space, then reload the page.',
            });
        },
        extraIncrementalIDBOptions: {
            // Another tab deleted this database (signed out, say), and Loki has
            // closed our connection. WatermelonDB's advice is to reload.
            onversionchange: () => window.location.reload(),

            // Two tabs wrote; the last one wins. Not resynced here: that writes
            // again, and two open tabs would keep overwriting each other. The
            // database is a cache of the server, so the next fetch corrects it.
            onDidOverwrite: () => logWarning('database overwritten, another tab was writing to it', dbName),
        },
    });
}

/**
 * Closes the IndexedDB connection a LokiJS-backed adapter holds open.
 *
 * IndexedDB refuses to delete (or upgrade) a database while another
 * connection to it is open, which is what produces "Deleting database failed
 * because it's blocked by another connection". On native, dropping the
 * WatermelonDB client is enough because the SQLite files can be unlinked
 * while open; on web the connection has to be closed explicitly.
 *
 * WatermelonDB exposes no public close(), so this reaches into the Loki
 * driver's persistence adapter. Autosave is disabled first so a queued save
 * cannot immediately re-open the connection. The adapter lazily re-opens on
 * the next operation, so only call this once the database is being
 * discarded.
 */
export function closeAdapterConnection(adapter: CloseableAdapter): void {
    const underlying = 'underlyingAdapter' in adapter ? adapter.underlyingAdapter : adapter;
    const driver = (underlying as unknown as {_driver?: {loki?: LokiInternals}})._driver;
    const loki = driver?.loki;
    const persistence = loki?.persistenceAdapter;
    if (!loki || !persistence?.idb) {
        return;
    }

    loki.autosaveDisable?.();
    persistence.idb.close();
    persistence.idb = null;
}
