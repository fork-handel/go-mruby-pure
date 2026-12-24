import {Database} from '@nozbe/watermelondb';
import type Model from '@nozbe/watermelondb/Model';
import type {Class} from '@nozbe/watermelondb/types';
import {Platform} from 'react-native';

import {
    JmapAddressBookModel,
    JmapCalendarEventCalendarModel,
    JmapCalendarEventModel,
    JmapCalendarModel,
    JmapContactAddressBookModel,
    JmapContactModel,
    JmapEmailMailboxModel,
    JmapEmailModel,
    JmapEmailSubmissionModel,
    JmapIdentityModel,
    JmapMailboxModel,
    JmapThreadModel,
    JmapVacationResponseModel,
    MatrixSyncStateModel,
    VikunjaBucketModel,
    VikunjaLabelModel,
    VikunjaProjectModel,
    VikunjaProjectViewModel,
    VikunjaTaskAssigneeModel,
    VikunjaTaskBucketModel,
    VikunjaTaskLabelModel,
    VikunjaTaskModel,
    VikunjaTaskPositionModel,
    VikunjaTaskRelationModel,
    VikunjaUserModel,
} from '@/database/models';
import ServerDataOperator from '@/database/operator/server_data_operator';
import {serverSchema} from '@/database/schema';
import {deleteWebDatabase, waitForWebDatabaseEngine} from '@/database/sqlite-web/Database';

import {closeAdapterConnection, createAdapter} from './adapter';
import type {CloseableAdapter} from './adapter.types';

type Models = Array<Class<Model>>;

export type AppDatabase = {
    database: Database;
    operator: ServerDataOperator;
};

class DatabaseManagerSingleton {
    public databases: Record<string, AppDatabase | undefined> = {};
    private readonly modelClasses: Models = [
        VikunjaUserModel,
        VikunjaProjectModel,
        VikunjaProjectViewModel,
        VikunjaLabelModel,
        VikunjaBucketModel,
        VikunjaTaskModel,
        VikunjaTaskLabelModel,
        VikunjaTaskAssigneeModel,
        VikunjaTaskRelationModel,
        VikunjaTaskPositionModel,
        VikunjaTaskBucketModel,
        MatrixSyncStateModel,
        JmapAddressBookModel,
        JmapContactModel,
        JmapContactAddressBookModel,
        JmapMailboxModel,
        JmapEmailModel,
        JmapEmailMailboxModel,
        JmapThreadModel,
        JmapEmailSubmissionModel,
        JmapIdentityModel,
        JmapVacationResponseModel,
        JmapCalendarModel,
        JmapCalendarEventModel,
        JmapCalendarEventCalendarModel,
    ];
    private readonly databaseDirectory = '/databases/';

    public initDatabase = async (dbKey: string): Promise<AppDatabase> => {
        const existing = this.databases[dbKey];
        if (existing) {
            return existing;
        }

        await waitForWebDatabaseEngine();
        const dbName = `${this.databaseDirectory}${dbKey}.db`;
        const adapter = createAdapter({dbName, schema: serverSchema});
        const database = new Database({adapter, modelClasses: this.modelClasses});
        const operator = new ServerDataOperator(database);
        const entry: AppDatabase = {database, operator};
        this.databases[dbKey] = entry;
        return entry;
    };

    public getDatabaseAndOperator = (dbKey: string): AppDatabase => {
        const entry = this.databases[dbKey];
        if (!entry) {
            throw new Error(`Database "${dbKey}" not initialized`);
        }
        return entry;
    };

    public getDatabase = (dbKey: string): Database => this.getDatabaseAndOperator(dbKey).database;

    public closeDatabase = (dbKey: string): void => {
        const entry = this.databases[dbKey];
        if (!entry) {
            return;
        }
        this.closeWebConnection(entry.database.adapter);
        delete this.databases[dbKey];
    };

    public deleteDatabase = (dbKey: string): void => {
        this.closeDatabase(dbKey);
        if (Platform.OS === 'web') {
            deleteWebDatabase(`${this.databaseDirectory}${dbKey}.db`);
        }
    };

    private closeWebConnection = (adapter?: CloseableAdapter): void => {
        if (Platform.OS !== 'web' || !adapter) {
            return;
        }
        closeAdapterConnection(adapter);
    };
}

const DatabaseManager = new DatabaseManagerSingleton();
export default DatabaseManager;
