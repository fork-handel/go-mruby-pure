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
 * On web, WatermelonDB's SQLiteAdapter runs its JS driver (`sqlite-node/DatabaseBridge` ->
 * `DatabaseDriver`), which talks to SQLite through this synchronous class. metro.config.js
 * swaps it for this file on web, backed by expo-sqlite's wasm build persisted in OPFS.
 *
 * Requires cross-origin isolation (COOP/COEP headers) for SharedArrayBuffer + Atomics.
 */

type Args = SQLiteBindValue[];

function fileName(path: string): string {
    return path.slice(path.lastIndexOf('/') + 1);
}

const MEMORY = ':memory:';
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
            // enableMultiTabSupport (patches/expo-sqlite@58.0.19.patch, linked via deno.json):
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

export function closeWebDatabase(path: string): void {
    open.get(fileName(path))?.close();
}

export function deleteWebDatabase(path: string): void {
    closeWebDatabase(path);
    try {
        deleteDatabaseSync(fileName(path));
    } catch {
        // Never created, or already gone.
    }
}

let engineReady: Promise<void> | undefined;

export function waitForWebDatabaseEngine(): Promise<void> {
    engineReady ??= openDatabaseAsync(MEMORY).then((db) => db.closeAsync());
    return engineReady;
}
