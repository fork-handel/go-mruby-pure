import DatabaseManager from '@/database/manager';

// Scaffold shaped by appstore2/local-commands-tests-canonical-shape +
// appstore2/database-tests-lifecycle. Bodies land with the implementation.
Deno.test('moveTaskLocally should handle not found database', async () => {
    await DatabaseManager.initDatabase('vikunja-test');
    DatabaseManager.deleteDatabase('vikunja-test');
});

Deno.test('moveTaskLocally should move the task successfully', async () => {
    await DatabaseManager.initDatabase('vikunja-test');
    DatabaseManager.deleteDatabase('vikunja-test');
});

Deno.test('moveTaskLocally should handle errors', async () => {
    await DatabaseManager.initDatabase('vikunja-test');
    DatabaseManager.deleteDatabase('vikunja-test');
});

Deno.test('setTaskDoneLocally should handle not found database', async () => {
    await DatabaseManager.initDatabase('vikunja-test');
    DatabaseManager.deleteDatabase('vikunja-test');
});

Deno.test('setTaskDoneLocally should mark done successfully', async () => {
    await DatabaseManager.initDatabase('vikunja-test');
    DatabaseManager.deleteDatabase('vikunja-test');
});

Deno.test('setTaskDoneLocally should handle errors', async () => {
    await DatabaseManager.initDatabase('vikunja-test');
    DatabaseManager.deleteDatabase('vikunja-test');
});

Deno.test('setTaskFavoriteLocally should handle not found database', async () => {
    await DatabaseManager.initDatabase('vikunja-test');
    DatabaseManager.deleteDatabase('vikunja-test');
});

Deno.test('setTaskFavoriteLocally should mark favorite successfully', async () => {
    await DatabaseManager.initDatabase('vikunja-test');
    DatabaseManager.deleteDatabase('vikunja-test');
});

Deno.test('setTaskFavoriteLocally should handle errors', async () => {
    await DatabaseManager.initDatabase('vikunja-test');
    DatabaseManager.deleteDatabase('vikunja-test');
});
