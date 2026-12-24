import type { SyncStorage } from "react-native-matrix";

import { createChatSyncStorage } from "@/database/chat_sync_storage";
import DatabaseManager from "@/database/manager";
import {
  getSyncStateRow,
  prepareDeleteSyncState,
} from "@/queries/servers/sync_state";
import { logError } from "@/utils/log";

/**
 * Local chat commands: database-only operations for the signed-in user's
 * Matrix sync state. UI (screens) goes through commands, never the database
 * layer (`ui-uses-actions`); reads/writes go through `queries/servers/sync_state`
 * and the operator (root pattern: `packages/core/commands/local/*`).
 */

export const getChatSyncStorage = (dbKey = "chat"): SyncStorage =>
  createChatSyncStorage(dbKey);

/** Deletes the persisted sync payload for `key` (sign-out / session reset). */
export const clearChatSyncState = async (
  dbKey: string,
  key: string,
): Promise<{ error?: unknown }> => {
  try {
    const { database, operator } = DatabaseManager.getDatabaseAndOperator(
      dbKey,
    );
    const row = await getSyncStateRow(database, key);
    if (!row) return {};
    const prepared = await prepareDeleteSyncState(row);
    await operator.batchRecords(prepared, "clearChatSyncState");
    return {};
  } catch (error) {
    logError("Failed clearChatSyncState", error);
    return { error };
  }
};
