import {
    deleteDatabaseSync,
    openDatabaseAsync,
    openDatabaseSync,
    type SQLiteBindValue,
    type SQLiteDatabase,
} from 'expo-sqlite';

/**
 * Web stand-in for WatermelonDB's `adapters/sqlite/sqlite-node/Database.js`.
 *
 * On web, WatermelonDB's SQLiteAdapter runs its own JS driver
 * (`sqlite-node/DatabaseBridge` -> `DatabaseDriver`), the same one it uses
 * under Node. That driver talks to SQLite through this small synchronous
 * class, which upstream backs with better-sqlite3. metro.config.js swaps it
 * for this file on web, where expo-sqlite's synchronous API runs SQLite (wasm)
 * in a worker and persists it in the origin private file system. Same method
 * names and semantics as upstream, so the driver is used unchanged.
 *
 * expo-sqlite's web build blocks on SharedArrayBuffer + Atomics, so the page
 * must be cross-origin isolated (COOP/COEP, set in metro.config.js).
 */

type Args = SQLiteBindValue[];

// Driver paths look like `/databases/<name>.db`; OPFS keys are flat names.
function fileName(path: string): string {
    return path.slice(path.lastIndexOf('/') + 1);
}

const MEMORY = ':memory:';

// Open connections by file name, so DatabaseManager can close one before
// deleting it: expo-sqlite will not delete a database that is still open.
const open = new Map<string, Database>();

export default class Database {
    instance: SQLiteDatabase | undefined = undefined;
    path: string;

    constructor(path: string = MEMORY) {
        this.path = path === 'file::memory:' || path.includes('?mode=memory') ? MEMORY : path;
        this.open();
    }

    open(): void {
        try {
            // enableMultiTabSupport (patches/expo-sqlite@58.0.19.patch, expo/expo#50611):
            // without it a second tab fails with NoModificationAllowedError.
            this.instance = openDatabaseSync(this.isInMemoryDatabase() ? MEMORY : fileName(this.path), {
                enableMultiTabSupport: true,
            });
        } catch (error) {
            throw new Error(`Failed to open the database. - ${(error as Error).message}`);
        }
        if (!this.isInMemoryDatabase()) {
            open.set(fileName(this.path), this);
        }
    }

    close(): void {
        open.delete(fileName(this.path));
        this.instance?.closeSync();
        this.instance = undefined;
    }

    private get db(): SQLiteDatabase {
        if (!this.instance) {
            // Closed by DatabaseManager (sign-out, reset): reopen on demand,
            // as better-sqlite3 callers expect a usable handle.
            this.open();
        }
        return this.instance as SQLiteDatabase;
    }

    inTransaction(executeBlock: () => void): void {
        this.db.withTransactionSync(executeBlock);
    }

    execute(query: string, args: Args = []): void {
        this.db.runSync(query, args);
    }

    executeStatements(queries: string): void {
        this.db.execSync(queries);
    }

    queryRaw(query: string, args: Args = []): Record<string, unknown>[] {
        return this.db.getAllSync<Record<string, unknown>>(query, args);
    }

    count(query: string, args: Args = []): number {
        const results = this.db.getAllSync<{count?: number | string}>(query, args);
        if (results.length === 0) {
            throw new Error('Invalid count query, can`t find next() on the result');
        }
        const {count} = results[0];
        if (count === undefined) {
            throw new Error('Invalid count query, can`t find `count` column');
        }
        return Number.parseInt(String(count), 10);
    }

    unsafeDestroyEverything(): void {
        if (this.isInMemoryDatabase()) {
            this.inTransaction(() => {
                for (const {name} of this.queryRaw("SELECT name FROM sqlite_master WHERE type = 'table'")) {
                    this.execute(`DROP TABLE IF EXISTS '${String(name)}'`);
                }
                this.execute('PRAGMA user_version=0');
            });
            return;
        }
        this.close();
        deleteDatabaseSync(fileName(this.path));
        this.open();
    }

    unsafeVacuum(): void {
        this.db.execSync('VACUUM');
    }

    isInMemoryDatabase(): boolean {
        return this.path === MEMORY;
    }

    get userVersion(): number {
        return this.db.getFirstSync<{user_version: number}>('PRAGMA user_version')?.user_version ?? 0;
    }

    set userVersion(version: number) {
        this.db.execSync(`PRAGMA user_version = ${Math.trunc(version)}`);
    }
}

/** Close the connection to `/databases/<name>.db` (or `<name>.db`), if open. */
export function closeWebDatabase(path: string): void {
    open.get(fileName(path))?.close();
}

/** Close, then delete, the database stored under `path`. Missing is fine. */
export function deleteWebDatabase(path: string): void {
    closeWebDatabase(path);
    try {
        deleteDatabaseSync(fileName(path));
    } catch {
        // Never created, or already gone.
    }
}

let engineReady: Promise<void> | undefined;

/**
 * expo-sqlite's sync calls throw until its web worker has loaded SQLite
 * ("Retry after the worker has finished loading, or await openDatabaseAsync()
 * once"). WatermelonDB's driver is synchronous, so DatabaseManager awaits
 * this before creating an adapter. Opening and closing a scratch in-memory
 * database is the documented way to wait; it runs once.
 */
export function waitForWebDatabaseEngine(): Promise<void> {
    engineReady ??= openDatabaseAsync(MEMORY).then((db) => db.closeAsync());
    return engineReady;
}
