// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Manual mock of the database manager, matching
// refs/mattermost-mobile/app/database/manager/__mocks__/index.ts: the JSI
// SQLite adapter cannot run under Jest, so tests get an in-memory LokiJS
// database with the same public surface.

import {Database, Q} from '@nozbe/watermelondb';
import LokiJSAdapter from '@nozbe/watermelondb/adapters/lokijs';
import logger from '@nozbe/watermelondb/utils/common/logger';
import {DeviceEventEmitter} from 'react-native';

import {Events} from '@plaatfm/core/constants';
import {DatabaseType, MIGRATION_EVENTS, MM_TABLES} from '@plaatfm/core/constants/database';
import AppDatabaseMigrations from '@plaatfm/core/database/migration/app';
import ServerDatabaseMigrations from '@plaatfm/core/database/migration/server';
import {GlobalModel, InfoModel, ServersModel, type PersistenceFlag} from '@plaatfm/core/database/models/app';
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
} from '@plaatfm/core/database/models/server';
import AppDataOperator from '@plaatfm/core/database/operator/app_data_operator';
import ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import {schema as appSchema} from '@plaatfm/core/database/schema/app';
import {serverSchema} from '@plaatfm/core/database/schema/server';
import {urlSafeBase64Encode} from '@plaatfm/core/utils/security';

import type Model from '@nozbe/watermelondb/Model';
import type {Class} from '@nozbe/watermelondb/types';

type ServerDatabases = {[x: string]: ServerDatabase | undefined};
type ServerDatabase = {database: Database; operator: ServerDataOperator};
type AppDatabase = {database: Database; operator: AppDataOperator};
type Models = Array<Class<Model>>;

const {SERVERS} = MM_TABLES.APP;
const APP_DATABASE = 'app';

if (__DEV__) {
    // @ts-ignore
    logger.silence();
}

class DatabaseManagerSingleton {
    public appDatabase?: AppDatabase;
    public serverDatabases: ServerDatabases = {};
    private readonly appModels: Models;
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
    }

    public initAppDatabase = async (): Promise<void> => {
        if (!this.appDatabase) {
            await this.createAppDatabase();
        }
    };

    public initServerDatabases = async (serverUrls: string[]): Promise<void> => {
        for await (const serverUrl of serverUrls) {
            await this.destroyServerDatabase(serverUrl);
            await this.initServerDatabase(serverUrl);
        }
        this.appDatabase?.operator.handleInfo({
            info: [
                {
                    build_number: '123',
                    created_at: Date.now(),
                    version_number: '2.0.0',
                },
            ],
            prepareRecordsOnly: false,
        });
    };

    public init = async (serverUrls: string[]): Promise<void> => {
        await this.initAppDatabase();
        await this.initServerDatabases(serverUrls);
    };

    private createAppDatabase = async (): Promise<AppDatabase | undefined> => {
        try {
            const modelClasses = this.appModels;
            const schema = appSchema;

            // autosave uses a timeout that doesn't get cleared when we close the database in tests
            // disabling it makes it so the tests don't leak memory
            const adapter = new LokiJSAdapter({
                dbName: APP_DATABASE,
                migrations: AppDatabaseMigrations,
                schema,
                useWebWorker: false,
                useIncrementalIndexedDB: true,
                extraLokiOptions: {autosave: false},
            });

            const database = new Database({adapter, modelClasses});
            const operator = new AppDataOperator(database);

            this.appDatabase = {database, operator};
            return this.appDatabase;
        } catch {
            // do nothing
        }

        return undefined;
    };

    public createServerDatabase = async ({
        config,
    }: {
        config: {dbName: string; dbType?: DatabaseType; displayName?: string; serverUrl?: string; identifier?: string};
    }): Promise<ServerDatabase | undefined> => {
        const {dbName, displayName, identifier, serverUrl} = config;

        if (serverUrl) {
            try {
                const migrations = ServerDatabaseMigrations;
                const modelClasses = this.serverModels;
                const schema = serverSchema;

                const adapter = new LokiJSAdapter({
                    dbName,
                    migrations,
                    schema,
                    useWebWorker: false,
                    useIncrementalIndexedDB: true,
                    extraLokiOptions: {autosave: false},
                });

                // Registers the new server connection into the DEFAULT database
                await this.addServerToAppDatabase({
                    displayName: displayName || dbName,
                    identifier,
                    serverUrl,
                });

                const database = new Database({adapter, modelClasses});
                const operator = new ServerDataOperator(database);

                this.serverDatabases[serverUrl] = {database, operator};
                return this.serverDatabases[serverUrl];
            } catch {
                // do nothing
            }
        }

        return undefined;
    };

    private initServerDatabase = async (serverUrl: string): Promise<void> => {
        await this.createServerDatabase({
            config: {
                dbName: urlSafeBase64Encode(serverUrl),
                dbType: DatabaseType.SERVER,
                serverUrl,
            },
        });
    };

    private addServerToAppDatabase = async ({
        displayName,
        identifier = '',
        serverUrl,
    }: {
        displayName: string;
        identifier?: string;
        serverUrl: string;
    }): Promise<void> => {
        try {
            const appDatabase = this.appDatabase?.database;
            if (appDatabase) {
                const isServerPresent = await this.isServerPresent(serverUrl);

                if (!isServerPresent) {
                    await appDatabase.write(async () => {
                        const serversCollection = appDatabase.collections.get(SERVERS);
                        await serversCollection.create((record) => {
                            const server = record as ServersModel;
                            server.dbPath = '';
                            server.displayName = displayName;
                            server.url = serverUrl;
                            server.identifier = identifier;
                            server.lastActiveAt = 0;
                        });
                    });
                } else if (identifier) {
                    await this.updateServerIdentifier(serverUrl, identifier);
                }
            }
        } catch {
            // do nothing
        }
    };

    public updateServerIdentifier = async (serverUrl: string, identifier: string, displayName?: string) => {
        const appDatabase = this.appDatabase?.database;
        if (appDatabase) {
            const server = await this.getServer(serverUrl);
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
            const server = await this.getServer(serverUrl);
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
            const server = await this.getServer(serverUrl);
            await appDatabase.write(async () => {
                await server?.update((record) => {
                    record.persistenceFlag = persistenceFlag;
                });
            });
        }
    };

    private isServerPresent = async (serverUrl: string): Promise<boolean> => {
        const server = await this.getServer(serverUrl);
        return Boolean(server);
    };

    public getActiveServerUrl = async (): Promise<string | undefined> => {
        const server = await this.getActiveServer();
        return server?.url;
    };

    public getActiveServerDisplayName = async (): Promise<string | undefined> => {
        const server = await this.getActiveServer();
        return server?.displayName;
    };

    public getServerUrlFromIdentifier = async (identifier: string): Promise<string | undefined> => {
        const server = await this.getServerByIdentifier(identifier);
        return server?.url;
    };

    public getAppDatabaseAndOperator = () => {
        const app = this.appDatabase;
        if (!app) {
            throw new Error('App database not found');
        }
        return app;
    };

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

    public getActiveServerDatabase = async (): Promise<Database | undefined> => {
        const server = await this.getActiveServer();
        if (server?.url) {
            return this.serverDatabases[server.url]!.database;
        }
        return undefined;
    };

    public setActiveServerDatabase = async (serverUrl: string): Promise<void> => {
        if (this.appDatabase?.database) {
            const database = this.appDatabase.database;
            await database.write(async () => {
                const servers = await database.collections.get(SERVERS).query(Q.where('url', serverUrl)).fetch();
                if (servers.length) {
                    await servers[0].update((record) => {
                        const server = record as ServersModel;
                        server.lastActiveAt = Date.now();
                    });
                    DeviceEventEmitter.emit(Events.ACTIVE_SERVER_CHANGED, {serverUrl});
                }
            });
        }
    };

    public wipeServerData = async (serverUrl: string): Promise<void> => {
        const server = await this.getServer(serverUrl);
        if (server) {
            delete this.serverDatabases[serverUrl];
            await this.createServerDatabase({
                config: {
                    dbName: urlSafeBase64Encode(serverUrl),
                    displayName: server.displayName,
                    identifier: server.identifier,
                    serverUrl,
                },
            });
        }
    };

    public deleteServerDatabase = async (serverUrl: string): Promise<void> => {
        const database = this.appDatabase?.database;
        if (database) {
            const server = await this.getServer(serverUrl);
            if (server) {
                await database.write(async () => {
                    await server.update((record) => {
                        record.lastActiveAt = 0;
                        record.identifier = '';
                    });
                });

                delete this.serverDatabases[serverUrl];
            }
        }
    };

    public destroyServerDatabase = async (serverUrl: string): Promise<void> => {
        const database = this.appDatabase?.database;
        if (database) {
            const server = await this.getServer(serverUrl);
            if (server) {
                database.write(async () => {
                    await server.destroyPermanently();
                });

                delete this.serverDatabases[serverUrl];
            }
        }
    };

    factoryReset = async (_shouldRemoveDirectory: boolean): Promise<boolean> => true;

    private buildMigrationCallbacks = (dbName: string) => ({
        onSuccess: () => DeviceEventEmitter.emit(MIGRATION_EVENTS.MIGRATION_SUCCESS, {dbName}),
        onStart: () => DeviceEventEmitter.emit(MIGRATION_EVENTS.MIGRATION_STARTED, {dbName}),
        onError: (error: Error) => DeviceEventEmitter.emit(MIGRATION_EVENTS.MIGRATION_ERROR, {dbName, error}),
    });

    public searchUrl = (toFind: string): string | undefined => {
        const strip = (u: string) => u.replace(/^https?:\/\//, '').replace(/\/+$/, '');
        return Object.keys(this.serverDatabases).find((k) => strip(k) === strip(toFind));
    };

    // These actions already exist but the mock fails when using them because of cyclic requires.
    private getServer = async (serverUrl: string) => {
        try {
            const {database} = this.getAppDatabaseAndOperator();
            const servers = await database.get<ServersModel>(SERVERS).query(Q.where('url', serverUrl)).fetch();
            return servers?.[0];
        } catch {
            return undefined;
        }
    };

    private getAllServers = async () => {
        try {
            const {database} = this.getAppDatabaseAndOperator();
            return database.get<ServersModel>(MM_TABLES.APP.SERVERS).query().fetch();
        } catch {
            return [];
        }
    };

    private getActiveServer = async () => {
        try {
            const servers = await this.getAllServers();
            return servers?.filter((s) => s.identifier)?.reduce((a, b) => (b.lastActiveAt > a.lastActiveAt ? b : a));
        } catch {
            return undefined;
        }
    };

    private getServerByIdentifier = async (identifier: string) => {
        try {
            const {database} = this.getAppDatabaseAndOperator();
            const servers = await database.get<ServersModel>(SERVERS).query(Q.where('identifier', identifier)).fetch();
            return servers?.[0];
        } catch {
            return undefined;
        }
    };
}

const DatabaseManager = new DatabaseManagerSingleton();
export default DatabaseManager;
