import type {AppSchema} from '@nozbe/watermelondb';
import type {DatabaseAdapter} from '@nozbe/watermelondb/adapters/type';
import type {SchemaMigrations} from '@nozbe/watermelondb/Schema/migrations';
import type {MigrationEvents} from '@nozbe/watermelondb/adapters/sqlite/type';

export type AdapterOptions = {
    dbName: string;
    schema: AppSchema;
    migrations?: SchemaMigrations;
    migrationEvents?: MigrationEvents;
};

// `Database.adapter` is WatermelonDB's compat wrapper; the concrete adapter
// (LokiJS on web, SQLite on native) hangs off `underlyingAdapter`.
export type CloseableAdapter = DatabaseAdapter | {underlyingAdapter: DatabaseAdapter};
