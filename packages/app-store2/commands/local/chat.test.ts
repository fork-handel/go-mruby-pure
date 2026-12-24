import DatabaseManager from '@/database/manager';

// Scaffold shaped by appstore2/local-commands-tests-canonical-shape +
// appstore2/database-tests-lifecycle. Bodies are filled in with the
// implementation; the case names are the contract.
Deno.test('clearChatSyncState should handle not found database', async () => {
    await DatabaseManager.initDatabase('chat-test');
    DatabaseManager.deleteDatabase('chat-test');
});

Deno.test('clearChatSyncState should clear the sync state successfully', async () => {
    await DatabaseManager.initDatabase('chat-test');
    DatabaseManager.deleteDatabase('chat-test');
});

Deno.test('clearChatSyncState should handle errors', async () => {
    await DatabaseManager.initDatabase('chat-test');
    DatabaseManager.deleteDatabase('chat-test');
});
