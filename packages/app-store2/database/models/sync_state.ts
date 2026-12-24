import {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';

import {MM_TABLES} from '@/constants/database';
import type MatrixSyncStateModelInterface from '@/types/database/models/sync_state';

const {SYNC_STATE} = MM_TABLES.SERVER;

/**
 * One key/value row (root app's `Global` table pattern). For chat this holds the
 * accumulated `/sync` payload that react-native-matrix's PersistentSyncStore
 * persists through its opaque SyncStorage interface — the blob is the SDK's,
 * the row is ours. Accessors read/write the raw record directly (no legacy
 * decorators in this package).
 */
export default class MatrixSyncStateModel extends Model implements MatrixSyncStateModelInterface {
    static table = SYNC_STATE;

    static associations: Associations = {};

    private get raw() {
        return this._raw as unknown as Record<string, unknown>;
    }

    get key(): string {
        return this.raw.key as string;
    }
    set key(value: string) {
        this._setRaw('key', value as never);
    }

    get value(): string {
        return this.raw.value as string;
    }
    set value(value: string) {
        this._setRaw('value', value as never);
    }
}
