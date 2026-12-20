import {Database, Q} from '@nozbe/watermelondb';
import type Model from '@nozbe/watermelondb/Model';
import logger from '@nozbe/watermelondb/utils/common/logger';
import type {Class} from '@nozbe/watermelondb/types';
import {nativeApplicationVersion, nativeBuildVersion} from 'expo-application';
import {Directory, File, Paths} from 'expo-file-system';
import {DeviceEventEmitter, Platform} from 'react-native';

import {Events} from '@/constants';
import {DatabaseType, MIGRATION_EVENTS, MM_TABLES} from '@/constants/database';
import AppDatabaseMigrations from '@/database/migration/app';
import ServerDatabaseMigrations from '@/database/migration/server';
import {GlobalModel, InfoModel, ServersModel, type PersistenceFlag} from '@/database/models/app';
import {
    ActivityModel,
    ApplicationModel,
    ConfigModel,
    DriveModel,
    GroupMembershipModel,
    GroupModel,
    PreferenceModel,
    RoleModel,
    ResourceModel,
    ResourceTagModel,
    ShareModel,
    SystemModel,
    TagModel,
    UserModel,
} from '@/database/models/server';
import AppDataOperator from '@/database/operator/app_data_operator';
import ServerDataOperator from '@/database/operator/server_data_operator';
import {attemptServerDatabaseRecovery} from '@/database/recovery';
import {schema as appSchema} from '@/database/schema/app';
import {serverSchema} from '@/database/schema/server';
import {beforeUpgrade} from '@/helpers/database/upgrade';
import {findActiveServer, findServer, findServerByIdentifier} from '@/queries/app/server_records';
import {deleteFile} from '@/utils/file';
import {logDebug, logError} from '@/utils/log';
import {deleteIOSDatabase, getIOSAppGroupDetails, renameIOSDatabase} from '@/utils/mattermost_managed';
import {urlSafeBase64Encode} from '@/utils/security';

import {createAdapter, closeAdapterConnection} from '@/database/manager/adapter';
import type {CloseableAdapter} from '@/database/manager/adapter.types';

type ActiveServerOptions = {
    skipJailbreakCheck?: boolean;
    skipBiometricCheck?: boolean;
    forceSwitch?: boolean;
};

type NativeDirectory = Directory & {
    create(options?: unknown): void;
    delete(): void;
};

// expo-file-system's web typings expose only a subset of the native
// FileSystemFile/Directory API; these are the native-only members used below.
type NativeFile = File & {
    info(options?: unknown): {exists: boolean};
    move(destination: File): Promise<void>;
    delete(): void;
};

type RegisterServerDatabaseArgs = {
    databaseFilePath: string;
    displayName: string;
    serverUrl: string;
    identifier?: string;
};

type CreateServerDatabaseArgs = {
    config: CreateServerDatabaseConfig;
    shouldAddToAppDatabase?: boolean;
};

type CreateServerDatabaseConfig = {
    dbName: string;
    dbType?: DatabaseType;
    displayName?: string;
    serverUrl?: string;
    identifier?: string;
};

type ServerDatabases = {[x: string]: ServerDatabase | undefined};

type ServerDatabase = {database: Database; operator: ServerDataOperator};

type AppDatabase = {database: Database; operator: AppDataOperator};

type Models = Array<Class<Model>>;

const {SERVERS} = MM_TABLES.APP;
const APP_DATABASE = 'app';

class DatabaseManagerSingleton {
    public appDatabase?: AppDatabase;
    public serverDatabases: ServerDatabases = {};
    private readonly appModels: Models;
    private readonly databaseDirectory: string;
    private readonly serverModels: Models;

    constructor() {
        this.appModels = [InfoModel, GlobalModel, ServersModel];
        this.serverModels = [
            SystemModel,
            ConfigModel,
            UserModel,
            DriveModel,
            ResourceModel,
            ShareModel,
            TagModel,
            ResourceTagModel,
            ActivityModel,
            GroupModel,
            GroupMembershipModel,
            ApplicationModel,
            PreferenceModel,
            RoleModel,
        ];

        if (Platform.OS === 'ios') {
            this.databaseDirectory = getIOSAppGroupDetails().appGroupDatabase;
        } else if (Platform.OS === 'web') {
            // expo-file-system has no web implementation, so reading
            // Paths.document there only logs "not supported on web". The web
            // adapter persists to IndexedDB, which needs a database name, not a
            // filesystem path.
            this.databaseDirectory = '/databases/';
        } else {
            // expo-file-system's typings expose the native-only `uri` member
            // only through the platform implementation; this branch is native.
            this.databaseDirectory = `${(Paths.document as unknown as {uri: string}).uri}/databases/`;
        }
    }

    public initAppDatabase = async (): Promise<void> => {
        if (!this.appDatabase) {
            await this.createAppDatabase();
        }
    };

    public initServerDatabases = async (serverUrls: string[]): Promise<void> => {
        const buildNumber = nativeBuildVersion;
        const versionNumber = nativeApplicationVersion;
        await beforeUpgrade.call(this, serverUrls, versionNumber, buildNumber);
        for await (const serverUrl of serverUrls) {
            await this.initServerDatabase(serverUrl);
        }
        // mattermost-mobile always has native version numbers; on web
        // expo-application returns null, and handleInfo rejects an empty
        // version_number, so there is nothing to record there.
        if (buildNumber && versionNumber) {
            this.appDatabase?.operator.handleInfo({
                info: [
                    {
                        build_number: buildNumber,
                        created_at: Date.now(),
                        version_number: versionNumber,
                    },
                ],
                prepareRecordsOnly: false,
            });
        }
    };

    public init = async (serverUrls: string[]): Promise<void> => {
        logDebug('DatabaseManager: Initializing');
        await this.initAppDatabase();
        await this.initServerDatabases(serverUrls);
    };

    /**
     * createAppDatabase: Creates the App database. However,
     * if a database could not be created, it will return undefined.
     */
    private createAppDatabase = async (): Promise<AppDatabase | undefined> => {
        try {
            const databaseName = APP_DATABASE;

            if (Platform.OS === 'android') {
                (new Directory(this.databaseDirectory) as NativeDirectory).create({
                    intermediates: true,
                    idempotent: true,
                });
            }
            const databaseFilePath = this.getDatabaseFilePath(databaseName);
            const modelClasses = this.appModels;
            const schema = appSchema;

            const adapter = createAdapter({
                dbName: databaseFilePath,
                migrationEvents: this.buildMigrationCallbacks(databaseName),
                migrations: AppDatabaseMigrations,
                schema,
            });

            const database = new Database({adapter, modelClasses});
            const operator = new AppDataOperator(database);

            this.appDatabase = {
                database,
                operator,
            };

            return this.appDatabase;
        } catch (e) {
            logError('Unable to create the App Database!!', e);
        }

        return undefined;
    };

    /**
     * createServerDatabase: Creates a server database and registers the server in the app database.
     * If a database connection could not be created, it returns undefined.
     */
    public createServerDatabase = async ({config}: CreateServerDatabaseArgs): Promise<ServerDatabase | undefined> => {
        const {dbName, displayName, identifier, serverUrl} = config;

        if (serverUrl) {
            try {
                // Replacing an existing client would leak its IndexedDB
                // connection on web (and the old database with it), so close
                // it before creating the new adapter.
                this.closeWebDatabaseConnection(this.serverDatabases[serverUrl]?.database.adapter);
                delete this.serverDatabases[serverUrl];

                const databaseName = urlSafeBase64Encode(serverUrl);
                const databaseFilePath = this.getDatabaseFilePath(databaseName);
                const migrations = ServerDatabaseMigrations;
                const modelClasses = this.serverModels;
                const schema = serverSchema;

                const server = await findServer(this.appDatabase?.database, serverUrl);
                const zpm = server?.persistenceFlag === 'zero-persistence';

                if (zpm) {
                    try {
                        await this.deleteServerDatabaseFiles(serverUrl);
                    } catch {
                        logDebug('createServerDatabase: no stale database to delete', serverUrl);
                    }
                }

                const adapter = createAdapter({
                    dbName: zpm ? `zpm_${databaseName}` : databaseFilePath,
                    migrationEvents: this.buildMigrationCallbacks(databaseName, serverUrl),
                    migrations,
                    schema,
                });

                // Registers the new server connection into the DEFAULT database
                await this.addServerToAppDatabase({
                    databaseFilePath: zpm ? '' : databaseFilePath,
                    displayName: displayName || dbName,
                    identifier,
                    serverUrl,
                });

                const database = new Database({adapter, modelClasses});
                const operator = new ServerDataOperator(database);
                const serverDatabase = {database, operator};

                this.serverDatabases[serverUrl] = serverDatabase;

                return serverDatabase;
            } catch (e) {
                logError('Error initializing database', e);
                const recovered = await attemptServerDatabaseRecovery(this, serverUrl, e, 'createServerDatabase');
                if (recovered) {
                    return this.serverDatabases[serverUrl];
                }
            }
        }

        return undefined;
    };

    /**
     * initServerDatabase: initializes the server database.
     */
    private initServerDatabase = async (serverUrl: string): Promise<void> => {
        await this.createServerDatabase({
            config: {
                dbName: serverUrl,
                dbType: DatabaseType.SERVER,
                serverUrl,
            },
        });
    };

    /**
     * addServerToAppDatabase: Adds a record in the 'app' database - into the 'servers' table -
     * for this new server connection.
     */
    private addServerToAppDatabase = async ({
        databaseFilePath,
        displayName,
        serverUrl,
        identifier = '',
    }: RegisterServerDatabaseArgs): Promise<void> => {
        try {
            const appDatabase = this.appDatabase?.database;
            if (appDatabase) {
                const serverModel = await findServer(this.appDatabase?.database, serverUrl);

                if (!serverModel) {
                    await appDatabase.write(async () => {
                        const serversCollection = appDatabase.get<ServersModel>(SERVERS);
                        await serversCollection.create((server) => {
                            server.dbPath = databaseFilePath;
                            server.displayName = displayName;
                            server.url = serverUrl;
                            server.identifier = identifier;
                            server.lastActiveAt = 0;
                        });
                    });
                } else if (serverModel.dbPath !== databaseFilePath) {
                    await appDatabase.write(async () => {
                        await serverModel.update((s) => {
                            s.dbPath = databaseFilePath;
                        });
                    });
                } else if (identifier) {
                    await this.updateServerIdentifier(serverUrl, identifier, displayName);
                }
            }
        } catch (e) {
            logError('Error adding server to App database', e);
        }
    };

    public updateServerIdentifier = async (serverUrl: string, identifier: string, displayName?: string) => {
        const appDatabase = this.appDatabase?.database;
        if (appDatabase) {
            const server = await findServer(this.appDatabase?.database, serverUrl);
            await appDatabase.write(async () => {
                await server?.update((record) => {
                    record.identifier = identifier;
                    if (displayName) {
                        record.displayName = displayName;
                    }
                });
            });
        }
    };

    public updateServerDisplayName = async (serverUrl: string, displayName: string) => {
        const appDatabase = this.appDatabase?.database;
        if (appDatabase) {
            const server = await findServer(this.appDatabase?.database, serverUrl);
            await appDatabase.write(async () => {
                await server?.update((record) => {
                    record.displayName = displayName;
                });
            });
        }
    };

    public updatePersistenceFlag = async (serverUrl: string, persistenceFlag: PersistenceFlag) => {
        const appDatabase = this.appDatabase?.database;
        if (appDatabase) {
            const server = await findServer(this.appDatabase?.database, serverUrl);
            await appDatabase.write(async () => {
                await server?.update((record) => {
                    record.persistenceFlag = persistenceFlag;
                });
            });
        }
    };

    /**
     * getActiveServerUrl: Get the server url for the active server database.
     */
    public getActiveServerUrl = async (): Promise<string | undefined> => {
        const server = await findActiveServer(this.appDatabase?.database);
        return server?.url;
    };

    /**
     * getActiveServerDisplayName: Get the server display name for the active server database.
     */
    public getActiveServerDisplayName = async (): Promise<string | undefined> => {
        const server = await findActiveServer(this.appDatabase?.database);
        return server?.displayName;
    };

    public getServerUrlFromIdentifier = async (identifier: string): Promise<string | undefined> => {
        const server = await findServerByIdentifier(this.appDatabase?.database, identifier);
        return server?.url;
    };

    /**
     * getActiveServerDatabase: Get the record for the active server database.
     */
    public getActiveServerDatabase = async (): Promise<Database | undefined> => {
        const server = await findActiveServer(this.appDatabase?.database);
        if (server?.url) {
            return this.serverDatabases[server.url]?.database;
        }

        return undefined;
    };

    /**
     * getAppDatabaseAndOperator: returns the App database and operator.
     * Use within a try/catch block.
     */
    public getAppDatabaseAndOperator = () => {
        const app = this.appDatabase;
        if (!app) {
            throw new Error('App database not found');
        }

        return app;
    };

    /**
     * getServerDatabaseAndOperator: returns the database and operator for a specific server.
     * Use within a try/catch block.
     */
    public getServerDatabaseAndOperator = (serverUrl: string) => {
        const server = this.serverDatabases[serverUrl];
        if (!server) {
            throw new Error(`${serverUrl} database not found`);
        }

        return server;
    };

    public getServerUrlForDatabase = (database: Database): string | undefined => {
        const databaseName = (database.adapter as {dbName?: string} | undefined)?.dbName;

        return Object.entries(this.serverDatabases).find(([, serverDatabase]) => {
            if (!serverDatabase) {
                return false;
            }

            if (serverDatabase.database === database) {
                return true;
            }

            return (serverDatabase.database.adapter as {dbName?: string} | undefined)?.dbName === databaseName;
        })?.[0];
    };

    /**
     * setActiveServerDatabase: Set the new active server database.
     * This method should be called when switching to another server.
     */
    public setActiveServerDatabase = async (serverUrl: string, options?: ActiveServerOptions): Promise<void> => {
        if (this.appDatabase?.database) {
            const database = this.appDatabase.database;
            await database.write(async () => {
                const servers = await database.get<ServersModel>(SERVERS).query(Q.where('url', serverUrl)).fetch();
                if (servers.length) {
                    await servers[0].update((server) => {
                        server.lastActiveAt = Date.now();
                    });
                    DeviceEventEmitter.emit(Events.ACTIVE_SERVER_CHANGED, {serverUrl, options});
                }
            });
        }
    };

    /**
     * wipeServerData: Removes the database from disk and drops the in-memory
     * WatermelonDB client. The 'servers' row is left untouched.
     */
    public wipeServerData = async (serverUrl: string): Promise<void> => {
        const server = await findServer(this.appDatabase?.database, serverUrl);
        if (!server) {
            return;
        }
        this.closeWebDatabaseConnection(this.serverDatabases[serverUrl]?.database.adapter);
        delete this.serverDatabases[serverUrl];
        await this.deleteServerDatabaseFiles(serverUrl);
        const db = await this.createServerDatabase({
            config: {
                dbName: serverUrl,
                displayName: server.displayName,
                identifier: server.identifier,
                serverUrl,
            },
        });
        if (!db) {
            throw new Error(`wipeServerData: failed to re-create database for ${serverUrl}`);
        }
    };

    /**
     * deleteServerDatabase: Removes the database from disk and sets the
     * last_active_at to '0' in the 'servers' table from the APP database.
     */
    public deleteServerDatabase = async (serverUrl: string): Promise<void> => {
        const database = this.appDatabase?.database;
        if (database) {
            const server = await findServer(this.appDatabase?.database, serverUrl);
            if (server) {
                await database.write(async () => {
                    await server.update((record) => {
                        record.lastActiveAt = 0;
                        record.identifier = '';
                    });
                });

                this.closeWebDatabaseConnection(this.serverDatabases[serverUrl]?.database.adapter);
                delete this.serverDatabases[serverUrl];
                await this.deleteServerDatabaseFiles(serverUrl);
            }
        }
    };

    /**
     * destroyServerDatabase: Removes the database from disk and removes the
     * entry in the 'servers' table from the APP database.
     */
    public destroyServerDatabase = async (serverUrl: string): Promise<void> => {
        const database = this.appDatabase?.database;
        if (database) {
            const server = await findServer(this.appDatabase?.database, serverUrl);
            if (server) {
                database.write(async () => {
                    await server.destroyPermanently();
                });

                this.closeWebDatabaseConnection(this.serverDatabases[serverUrl]?.database.adapter);
                delete this.serverDatabases[serverUrl];
                this.deleteServerDatabaseFiles(serverUrl);
            }
        }
    };

    public deleteServerDatabaseFiles = async (serverUrl: string): Promise<void> => {
        const databaseName = urlSafeBase64Encode(serverUrl);
        return this.deleteServerDatabaseFilesByName(databaseName);
    };

    private closeWebDatabaseConnection = (adapter?: CloseableAdapter): void => {
        if (Platform.OS !== 'web' || !adapter) {
            return;
        }
        closeAdapterConnection(adapter);
    };

    private closeAllWebDatabaseConnections = (): void => {
        if (Platform.OS !== 'web') {
            return;
        }
        this.closeWebDatabaseConnection(this.appDatabase?.database.adapter);
        for (const server of Object.values(this.serverDatabases)) {
            this.closeWebDatabaseConnection(server?.database.adapter);
        }
    };

    private deleteIndexedDBDatabase = (name: string): Promise<void> => {
        return new Promise((resolve) => {
            const request = globalThis.indexedDB?.deleteDatabase(name);
            if (!request) {
                resolve();
                return;
            }
            request.onsuccess = () => resolve();
            request.onerror = () => resolve();
            request.onblocked = () => {
                // Another connection (usually another tab) is still open. Its
                // versionchange handler closes it, and the delete then
                // completes. Resolving here would race a newly opened
                // connection against the still-pending delete, which can wipe
                // the new database.
                logDebug('deleteIndexedDBDatabase: blocked by another connection', name);
            };
        });
    };

    private deleteServerDatabaseFilesByName = async (databaseName: string): Promise<void> => {
        if (Platform.OS === 'ios') {
            await deleteIOSDatabase({databaseName});
            return;
        }

        if (Platform.OS === 'web') {
            // LokiJS persists to IndexedDB under the adapter's dbName; drop it
            // the same way the native branch drops the SQLite files. Any open
            // connection must be closed first, otherwise IndexedDB blocks the
            // delete (the caller closes it before calling this).
            await this.deleteIndexedDBDatabase(`${this.databaseDirectory}${databaseName}.db`);
            await this.deleteIndexedDBDatabase(`zpm_${databaseName}`);
            return;
        }

        const filesDir = this.databaseDirectory;
        deleteFile(`${filesDir}${databaseName}.db`);
        deleteFile(`${filesDir}${databaseName}.db-shm`);
        deleteFile(`${filesDir}${databaseName}.db-wal`);
        deleteFile(`${filesDir}${databaseName}.db-journal`);
    };

    /**
     * renameDatabase: Renames the database files for a server.
     */
    private renameDatabase = async (databaseName: string, newDBName: string): Promise<void> => {
        if (Platform.OS === 'ios') {
            renameIOSDatabase(databaseName, newDBName);
            return;
        }

        const filesDir = this.databaseDirectory;
        const databaseFile = `${filesDir}${databaseName}.db`;
        const databaseShm = `${filesDir}${databaseName}.db-shm`;
        const databaseWal = `${filesDir}${databaseName}.db-wal`;

        const newDatabaseFile = `${filesDir}${newDBName}.db`;
        const newDatabaseShm = `${filesDir}${newDBName}.db-shm`;
        const newDatabaseWal = `${filesDir}${newDBName}.db-wal`;

        if ((new File(newDatabaseFile) as NativeFile).info().exists) {
            return;
        }

        if (!(new File(databaseFile) as NativeFile).info().exists) {
            return;
        }

        try {
            await (new File(databaseFile) as NativeFile).move(new File(newDatabaseFile));
            await (new File(databaseShm) as NativeFile).move(new File(newDatabaseShm));
            await (new File(databaseWal) as NativeFile).move(new File(newDatabaseWal));
        } catch {
            // do nothing
        }
    };

    /**
     * factoryReset: Removes the databases directory and all its contents.
     */
    factoryReset = async (shouldRemoveDirectory: boolean): Promise<boolean> => {
        try {
            if (Platform.OS === 'ios') {
                deleteIOSDatabase({shouldRemoveDirectory});
                return true;
            }

            if (Platform.OS === 'web') {
                // Close this tab's IndexedDB connections first, otherwise every
                // delete below is blocked by them.
                this.closeAllWebDatabaseConnections();
                const databases = await (
                    globalThis.indexedDB as IDBFactory & {databases?: () => Promise<Array<{name: string}>>}
                )?.databases?.();
                await Promise.all(
                    (databases ?? []).map((db) => {
                        if (!db.name) {
                            return Promise.resolve();
                        }
                        return this.deleteIndexedDBDatabase(db.name);
                    }),
                );
                return true;
            }

            (new Directory(this.databaseDirectory) as NativeDirectory).delete();
            return true;
        } catch {
            return false;
        }
    };

    /**
     * buildMigrationCallbacks: callbacks that monitor the migration process.
     */
    private buildMigrationCallbacks = (dbName: string, serverUrl?: string) => {
        return {
            onSuccess: () => {
                logDebug('DB Migration success', dbName);
                return DeviceEventEmitter.emit(MIGRATION_EVENTS.MIGRATION_SUCCESS, {dbName});
            },
            onStart: () => {
                logDebug('DB Migration start', dbName);
                return DeviceEventEmitter.emit(MIGRATION_EVENTS.MIGRATION_STARTED, {dbName});
            },
            onError: (error: Error) => {
                logDebug('DB Migration error', dbName);
                if (serverUrl) {
                    void attemptServerDatabaseRecovery(this, serverUrl, error, `migration:${dbName}`);
                }
                return DeviceEventEmitter.emit(MIGRATION_EVENTS.MIGRATION_ERROR, {dbName, error});
            },
        };
    };

    /**
     * getDatabaseFilePath: returns the database file path for the current platform.
     */
    private getDatabaseFilePath = (dbName: string): string => {
        return Platform.OS === 'ios'
            ? `${this.databaseDirectory}/${dbName}.db`
            : `${this.databaseDirectory}${dbName}.db`;
    };

    /**
     * searchUrl returns the serverUrl that matches the passed string among the
     * servers currently loaded. Returns undefined if none found.
     */
    public searchUrl = (toFind: string): string | undefined => {
        const strip = (u: string) => u.replace(/^https?:\/\//, '').replace(/\/+$/, '');
        const toFindWithoutProtocol = strip(toFind);
        return Object.keys(this.serverDatabases).find((k) => strip(k) === toFindWithoutProtocol);
    };
}

if (!__DEV__) {
    // @ts-ignore
    logger.silence();
}

const DatabaseManager = new DatabaseManagerSingleton();
export default DatabaseManager;
