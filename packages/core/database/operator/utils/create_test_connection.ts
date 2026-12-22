// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {Database} from '@nozbe/watermelondb';
import LokiJSAdapter from '@nozbe/watermelondb/adapters/lokijs';

import {serverSchema} from '@plaatfm/core/database/schema/server';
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

export const createTestConnection = async ({
    databaseName = 'db_name',
    setActive = false,
}: {
    databaseName?: string;
    setActive?: boolean;
} = {}) => {
    const adapter = new LokiJSAdapter({
        dbName: databaseName,
        schema: serverSchema,
        useWebWorker: false,
        useIncrementalIndexedDB: false,
    });
    const database = new Database({
        adapter,
        modelClasses: [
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
        ],
    });
    return database;
};
