import type {AppSchema} from '@nozbe/watermelondb';
import type {DatabaseAdapter} from '@nozbe/watermelondb/adapters/type';
import type {MigrationEvents} from '@nozbe/watermelondb/adapters/sqlite/type';
import type {SchemaMigrations} from '@nozbe/watermelondb/Schema/migrations';

export type AdapterOptions = {
    dbName: string;
    schema: AppSchema;
    migrations?: SchemaMigrations;
    migrationEvents?: MigrationEvents;
};

export type CloseableAdapter =
    | DatabaseAdapter
    | {
          underlyingAdapter: DatabaseAdapter;
      };
