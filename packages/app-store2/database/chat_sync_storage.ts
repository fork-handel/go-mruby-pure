import type {SyncStorage} from 'react-native-matrix';

import DatabaseManager from '@/database/manager';
import {
    getSyncStateRow,
    getSyncStateValue,
    prepareDeleteSyncState,
    prepareSetSyncStateValue,
} from '@/queries/servers/sync_state';

/**
 * The host `SyncStorage` for chat: react-native-matrix's PersistentSyncStore
 * persists its accumulated `/sync` payload (next_batch + rooms/account data,
 * one opaque JSON blob) through this three-method KV interface. Backed by the
 * SQLite `MatrixSyncState` table — reads via `queries/servers/sync_state`,
 * writes prepared there and batched via the operator, so this adapter is a
 * command-side composition, not a second query layer.
 */
export function createChatSyncStorage(dbKey = 'chat'): SyncStorage {
    const entry = () => DatabaseManager.initDatabase(dbKey);

    return {
        async getItem(key: string): Promise<string | null> {
            const {database} = await entry();
            return getSyncStateValue(database, key);
        },

        async setItem(key: string, value: string): Promise<void> {
            const {database, operator} = await entry();
            const prepared = await prepareSetSyncStateValue(database, key, value);
            await operator.batchRecords(prepared, 'chatSyncStorage.setItem');
        },

        async removeItem(key: string): Promise<void> {
            const {database, operator} = await entry();
            const row = await getSyncStateRow(database, key);
            if (!row) return;
            const prepared = await prepareDeleteSyncState(row);
            await operator.batchRecords(prepared, 'chatSyncStorage.removeItem');
        },
    };
}
