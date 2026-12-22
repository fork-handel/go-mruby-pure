// Native uses WatermelonDB's JSI SQLite driver; the expo-sqlite web backend in
// Database.web.ts is never loaded there. Only the helpers DatabaseManager calls
// are kept, as no-ops: native files can be unlinked while open.

export function closeWebDatabase(_path: string): void {}

export function deleteWebDatabase(_path: string): void {}

export function waitForWebDatabaseEngine(): Promise<void> {
    return Promise.resolve();
}
