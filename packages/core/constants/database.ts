import keyMirror from '@plaatfm/core/utils/key_mirror';

export const MM_TABLES = {
    APP: {
        INFO: 'Info',
        GLOBAL: 'Global',
        SERVERS: 'Servers',
    },
    SERVER: {
        SYSTEM: 'System',
        CONFIG: 'Config',
        USER: 'User',
        DRIVE: 'Drive',
        RESOURCE: 'Resource',
        SHARE: 'Share',
        TAG: 'Tag',
        RESOURCE_TAG: 'ResourceTag',
        ACTIVITY: 'Activity',
        GROUP: 'Group',
        GROUP_MEMBERSHIP: 'GroupMembership',
        APPLICATION: 'Application',
        PREFERENCE: 'Preference',
        ROLE: 'Role',
    },
};

export const SYSTEM_IDENTIFIERS = {
    CURRENT_USER_ID: 'currentUserId',
    CURRENT_DRIVE_ID: 'currentDriveId',
    LOCALE: 'locale',
    THEME: 'theme',
    SESSION_EXPIRATION: 'sessionExpiration',
    WEBSOCKET: 'WebSocket',
    ROLE_DEFINITIONS: 'roleDefinitions',
    APPS: 'apps',
};

export const GLOBAL_IDENTIFIERS = {
    DEVICE_TOKEN: 'deviceToken',
    ONBOARDING: 'onboarding',
    LAST_VIEWED_DRIVE: 'lastViewedDrive',
    LAST_VIEWED_PATH: 'lastViewedPath',
};

export enum OperationType {
    CREATE = 'CREATE',
    UPDATE = 'UPDATE',
    DELETE = 'DELETE',
}

export enum DatabaseType {
    DEFAULT,
    SERVER,
}

export const MIGRATION_EVENTS = keyMirror({
    MIGRATION_ERROR: null,
    MIGRATION_STARTED: null,
    MIGRATION_SUCCESS: null,
});

export default {
    GLOBAL_IDENTIFIERS,
    MM_TABLES,
    MIGRATION_EVENTS,
    SYSTEM_IDENTIFIERS,
};
