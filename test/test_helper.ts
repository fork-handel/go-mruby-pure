// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.
//
// Plaat.fm adaptation of Mattermost Mobile's test/test_helper.ts: same
// singleton shape and factory patterns, with entities and types replaced by
// plaat.fm's equivalents:
//   API shapes      src/api/rest/types.ts      (Mattermost: types/api/*.d.ts)
//   Model shapes    packages/core/types/database/models/server/*.ts
//                   (Mattermost: @typings/database/models/servers/*)
//   Raw row shapes  src/database/operator/server_data_operator/transformers/*

/* eslint-disable max-lines */

import {of as of$} from 'rxjs';

import {SYSTEM_IDENTIFIERS} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';

import type {Client} from '@plaatfm/core/client/rest';
import type {Activity, Application, Drive, DriveItem, Group, User} from '@plaatfm/core/client/rest/types';
import type {RawConfig} from '@plaatfm/core/database/operator/server_data_operator/transformers/config';
import type {RawGroupMembership} from '@plaatfm/core/database/operator/server_data_operator/transformers/group_membership';
import type {RawResourceTag} from '@plaatfm/core/database/operator/server_data_operator/transformers/resource_tag';
import type {RawRole} from '@plaatfm/core/database/operator/server_data_operator/transformers/role';
import type {RawShare} from '@plaatfm/core/database/operator/server_data_operator/transformers/share';
import type {RawSystem} from '@plaatfm/core/database/operator/server_data_operator/transformers/system';
import type {RawTag} from '@plaatfm/core/database/operator/server_data_operator/transformers/tag';
import type ActivityModel from '@plaatfm/core/types/database/models/server/activity';
import type ApplicationModel from '@plaatfm/core/types/database/models/server/application';
import type ConfigModel from '@plaatfm/core/types/database/models/server/config';
import type DriveModel from '@plaatfm/core/types/database/models/server/drive';
import type GroupMembershipModel from '@plaatfm/core/types/database/models/server/group_membership';
import type GroupModel from '@plaatfm/core/types/database/models/server/group';
import type PreferenceModel from '@plaatfm/core/types/database/models/server/preference';
import type ResourceModel from '@plaatfm/core/types/database/models/server/resource';
import type ResourceTagModel from '@plaatfm/core/types/database/models/server/resource_tag';
import type RoleModel from '@plaatfm/core/types/database/models/server/role';
import type ShareModel from '@plaatfm/core/types/database/models/server/share';
import type SystemModel from '@plaatfm/core/types/database/models/server/system';
import type TagModel from '@plaatfm/core/types/database/models/server/tag';
import type UserModel from '@plaatfm/core/types/database/models/server/user';

import type {APIClientInterface} from '@plaatfm/core/client/network_client';
import type {Model, Query, Relation} from '@nozbe/watermelondb';

const DEFAULT_LOCALE = 'en';

class TestHelperSingleton {
    basicUser: User | null;
    basicRoles: Record<string, RawRole> | null;

    constructor() {
        this.basicUser = null;
        this.basicRoles = null;
    }

    setupServerDatabase = async (url?: string) => {
        const serverUrl = url || 'https://example.com';
        await DatabaseManager.init([serverUrl]);
        const {database, operator} = DatabaseManager.serverDatabases[serverUrl]!;

        this.initMockEntities();

        // Add current user
        await operator.handleUsers({
            users: [this.basicUser!],
            prepareRecordsOnly: false,
        });

        await operator.handleRole({
            roles: Object.values(this.basicRoles!),
            prepareRecordsOnly: false,
        });

        // NOTE: not prepareCommonSystemValues + batchRecords (its Mattermost
        // shape): plaat.fm's version prepares records behind an async boundary,
        // and batching them in a later tick trips WatermelonDB's
        // "prepareUpdate must be sent to batch() synchronously" invariant.
        await operator.handleSystem({
            prepareRecordsOnly: false,
            systems: [{id: SYSTEM_IDENTIFIERS.CURRENT_USER_ID, value: this.basicUser!.id ?? ''}],
        });

        return {database, operator};
    };

    generateId = () => {
        // implementation taken from http://stackoverflow.com/a/2117523
        let id = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx';
        id = id.replace(/[xy]/g, (c) => {
            const r = Math.floor(Math.random() * 16);
            let v;

            if (c === 'x') {
                v = r;
            } else {
                v = (r & 0x3) | 0x8;
            }

            return v.toString(16);
        });

        return id;
    };

    createMockApiClient = (baseUrl = 'https://example.com'): APIClientInterface => {
        const mockApiClient: APIClientInterface = {
            baseUrl,
            delete: jest.fn(),
            head: jest.fn(),
            get: jest.fn(),
            patch: jest.fn(),
            post: jest.fn(),
            put: jest.fn(),
            upload: jest.fn(),
            config: {
                headers: undefined,
                sessionConfiguration: undefined,
                retryPolicyConfiguration: undefined,
                requestAdapterConfiguration: undefined,
                clientP12Configuration: undefined,
            },
            onClientError: jest.fn(),
            download: jest.fn(),
            getHeaders: jest.fn(),
            addHeaders: jest.fn(),
            importClientP12: jest.fn(),
            invalidate: jest.fn(),
        };

        return mockApiClient;
    };

    createClient = (baseUrl = 'https://example.com', bearerToken?: string): Client => {
        const mockApiClient = this.createMockApiClient(baseUrl);

        // Loaded lazily (not a top-level value import): @/api/rest pulls in
        // @/init/credentials -> react-native-keychain, whose real module
        // cannot load under Jest in suites without a keychain mock. Suites
        // that only use DB seeding (setupServerDatabase) must not drag it in.
        const {Client} = require('@plaatfm/core/client/rest') as typeof import('@plaatfm/core/client/rest');

        return new Client(mockApiClient, mockApiClient.baseUrl, bearerToken);
    };

    fakeEmail = () => {
        return 'success' + this.generateId() + '@simulator.amazonses.com';
    };

    fakeQuery = <T extends Model>(returnValue: T[]): Query<T> => {
        return {
            fetch: jest.fn().mockImplementation(async () => returnValue),
            observe: jest.fn().mockImplementation(() => of$(returnValue)),
            observeCount: jest.fn().mockImplementation(() => of$(returnValue.length)),
            fetchIds: jest.fn().mockImplementation(async () => returnValue.map((v) => v.id)),
        } as unknown as Query<T>;
    };

    fakeRelation = <T extends Model>(returnValue?: T): Relation<T> => {
        return {
            fetch: jest.fn().mockImplementation(async () => returnValue!),
            _model: {} as T,
            _columnName: '',
            _relationTableName: '',
            _isImmutable: false,
            _cachedObservable: of$(returnValue!),
            id: this.generateId(),
            then: jest.fn(),
            set: jest.fn(),
            observe: jest.fn().mockImplementation(() => of$(returnValue!)),
        };
    };

    fakeModel = () => {
        return {
            id: this.generateId(),
            _raw: {} as any,
            collection: {} as any,
            collections: {} as any,
            database: {} as any,
            db: {} as any,
            asModel: {} as any,
            _isEditing: false,
            _preparedState: 'create' as const,
            syncStatus: 'synced' as const,
            table: '',
            _subscribers: [],
            _getChanges: jest.fn(),
            update: jest.fn(),
            prepareUpdate: jest.fn(),
            cancelPrepareUpdate: jest.fn(),
            prepareMarkAsDeleted: jest.fn(),
            prepareDestroyPermanently: jest.fn(),
            markAsDeleted: jest.fn(),
            destroyPermanently: jest.fn(),
            experimentalMarkAsDeleted: jest.fn(),
            experimentalDestroyPermanently: jest.fn(),
            observe: jest.fn(),
            batch: jest.fn(),
            callWriter: jest.fn(),
            callReader: jest.fn(),
            subAction: jest.fn(),
            experimentalSubscribe: jest.fn(),
            _notifyChanged: jest.fn(),
            _notifyDestroyed: jest.fn(),
            _getRaw: jest.fn(),
            _setRaw: jest.fn(),
            _dangerouslySetRawWithoutMarkingColumnChange: jest.fn(),
            __ensureCanSetRaw: jest.fn(),
            __ensureNotDisposable: jest.fn(),
        };
    };

    // Entity factories copied field-for-field from src/api/rest/types.ts
    // (Mattermost's types/api equivalent) and from the transformer Raw types
    // for internal tables. Returned objects pass straight to operator.handle*.
    fakeUser = (overwrite?: Partial<User>): User => {
        return {
            id: this.generateId(),
            displayName: 'Test User',
            givenName: 'Test',
            surname: 'User',
            mail: this.fakeEmail(),
            onPremisesSamAccountName: this.generateId(),
            userType: 'Member',
            accountEnabled: true,
            preferredLanguage: DEFAULT_LOCALE,
            appRoleAssignments: [],
            roles: 'system_user',
            ...overwrite,
        };
    };

    fakeDrive = (overwrite?: Partial<Drive>): Drive => {
        return {
            id: this.generateId(),
            name: 'drive',
            description: '',
            driveType: 'personal',
            driveAlias: '',
            webUrl: '',
            createdDateTime: '2024-01-01T00:00:00.000Z',
            lastModifiedDateTime: '2024-01-01T00:00:00.000Z',
            owner: {user: {id: this.generateId(), displayName: 'Test User'}},
            quota: {total: 0, used: 0, remaining: 0, state: 'normal', deleted: 0},
            root: {id: this.generateId()},
            ...overwrite,
        };
    };

    fakeResource = (overwrite?: Partial<DriveItem>): DriveItem => {
        return {
            id: this.generateId(),
            name: 'file.txt',
            parentReference: {driveId: this.generateId(), id: this.generateId(), path: '/'},
            size: 100,
            file: {mimeType: 'text/plain'},
            createdDateTime: '2024-01-01T00:00:00.000Z',
            lastModifiedDateTime: '2024-01-01T00:00:00.000Z',
            ...overwrite,
        };
    };

    // Share rows are API Permission objects (src/api/rest/types.ts) plus the
    // resource_id/drive_id the share actions stamp on before storing.
    fakeShare = (overwrite?: Partial<RawShare>): RawShare => {
        return {
            id: this.generateId(),
            resource_id: this.generateId(),
            drive_id: this.generateId(),
            roles: ['viewer'],
            hasPassword: false,
            expirationDateTime: null,
            createdDateTime: '2024-01-01T00:00:00.000Z',
            grantedToV2: {},
            invitation: {invitedBy: {}},
            ...overwrite,
        };
    };

    fakeTag = (overwrite?: Partial<RawTag>): RawTag => {
        const tag = this.generateId();

        return {
            id: tag,
            tag,
            ...overwrite,
        };
    };

    fakeResourceTag = (overwrite?: Partial<RawResourceTag>): RawResourceTag => {
        return {
            resource_id: this.generateId(),
            tag: this.generateId(),
            ...overwrite,
        };
    };

    fakeActivity = (overwrite?: Partial<Activity>): Activity => {
        return {
            id: this.generateId(),
            times: {recordedTime: '2024-01-01T00:00:00.000Z'},
            template: {message: 'Test activity'},
            ...overwrite,
        };
    };

    fakeApplication = (overwrite?: Partial<Application>): Application => {
        return {
            id: this.generateId(),
            displayName: 'Test Application',
            appRoles: [],
            ...overwrite,
        };
    };

    fakeGroup = (overwrite?: Partial<Group>): Group => {
        return {
            id: this.generateId(),
            displayName: 'Test Group',
            description: '',
            groupTypes: [],
            members: [],
            ...overwrite,
        };
    };

    fakeGroupMembership = (overwrite?: Partial<RawGroupMembership>): RawGroupMembership => {
        return {
            group_id: this.generateId(),
            user_id: this.generateId(),
            role: 'member',
            ...overwrite,
        };
    };

    fakePreference = (overwrite?: Partial<PreferenceType>): PreferenceType => {
        return {
            category: 'theme',
            name: 'theme',
            user_id: this.generateId(),
            value: '',
            ...overwrite,
        };
    };

    fakeConfig = (overwrite?: Partial<RawConfig>): RawConfig => {
        return {
            id: this.generateId(),
            value: 'value',
            ...overwrite,
        };
    };

    fakeSystem = (overwrite?: Partial<RawSystem>): RawSystem => {
        return {
            id: this.generateId(),
            value: 'value',
            ...overwrite,
        };
    };

    fakeRole = (overwrite?: Partial<RawRole>): RawRole => {
        return {
            id: this.generateId(),
            name: this.generateId(),
            permissions: [],
            ...overwrite,
        };
    };

    // Model stubs copied from packages/core/types/database/models/server/*.ts,
    // following Mattermost's fake*Model pattern: fakeModel() base + scalar
    // fields + fakeRelation()/fakeQuery<T>([]) for relations and queries.
    fakeUserModel = (overwrite?: Partial<UserModel>): UserModel => {
        return {
            ...this.fakeModel(),
            remoteId: this.generateId(),
            displayName: 'Test User',
            givenName: 'Test',
            surname: 'User',
            mail: this.fakeEmail(),
            onPremisesSamAccountName: this.generateId(),
            userType: 'Member',
            accountEnabled: true,
            preferredLanguage: DEFAULT_LOCALE,
            appRoleAssignments: [],
            roles: 'system_user',
            drives: [],
            drive: {},
            identities: [],
            memberOf: [],
            passwordProfile: {},
            signInActivity: {},
            rawJson: '{}',
            lastFetchedAt: 0,
            groupMemberships: this.fakeQuery<GroupMembershipModel>([]),
            ownedDrives: this.fakeQuery<DriveModel>([]),
            preferences: this.fakeQuery<PreferenceModel>([]),
            groups: this.fakeQuery<GroupModel>([]),
            ...overwrite,
        };
    };

    fakeDriveModel = (overwrite?: Partial<DriveModel>): DriveModel => {
        return {
            ...this.fakeModel(),
            driveId: this.generateId(),
            name: 'drive',
            description: '',
            driveType: 'personal',
            driveAlias: '',
            webUrl: '',
            etag: '',
            createdDateTime: 0,
            lastModifiedDateTime: 0,
            createdBy: {},
            lastModifiedBy: {},
            owner: {},
            ownerId: this.generateId(),
            ownerDisplayName: 'Test User',
            quotaTotal: 0,
            quotaUsed: 0,
            quotaRemaining: 0,
            quotaState: '',
            quotaDeleted: 0,
            rootId: this.generateId(),
            rootWebDavUrl: '',
            rootDeletedState: '',
            parentReference: {},
            items: [],
            special: [],
            hasTrashedItems: false,
            contentType: '',
            rawJson: '{}',
            lastFetchedAt: 0,
            ownerUser: this.fakeRelation(),
            resources: this.fakeQuery<ResourceModel>([]),
            shares: this.fakeQuery<ShareModel>([]),
            ...overwrite,
        };
    };

    fakeResourceModel = (overwrite?: Partial<ResourceModel>): ResourceModel => {
        return {
            ...this.fakeModel(),
            remoteId: this.generateId(),
            driveId: this.generateId(),
            parentRemoteId: '',
            parentPath: '/',
            parentReference: {},
            path: '/',
            name: 'file.txt',
            description: '',
            etag: '',
            ctag: '',
            size: 0,
            webDavUrl: '',
            webUrl: '',
            downloadUrl: '',
            content: '',
            mimeType: '',
            isFolder: false,
            createdDateTime: 0,
            lastModifiedDateTime: 0,
            createdBy: {},
            lastModifiedBy: {},
            deletedState: '',
            deleted: {},
            hidden: false,
            meFollowing: false,
            tags: [],
            shareTypes: [],
            permissionsActions: [],
            remoteItem: {},
            file: {},
            folder: {},
            image: {},
            photo: {},
            audio: {},
            video: {},
            location: {},
            root: {},
            specialFolder: {},
            lockInfo: {},
            motionPhoto: {},
            livePhoto: {},
            clientSynchronize: false,
            pendingOperations: {},
            fileSystemInfo: {},
            trash: {},
            thumbnails: [],
            permissions: [],
            children: [],
            isFavorite: false,
            rawJson: '{}',
            lastFetchedAt: 0,
            drive: this.fakeRelation(),
            shares: this.fakeQuery<ShareModel>([]),
            resourceTags: this.fakeQuery<ResourceTagModel>([]),
            ...overwrite,
        };
    };

    fakeShareModel = (overwrite?: Partial<ShareModel>): ShareModel => {
        return {
            ...this.fakeModel(),
            remoteId: this.generateId(),
            resourceId: this.generateId(),
            driveId: this.generateId(),
            roles: [],
            grantedToV2: {},
            grantedToIdentities: [],
            link: {},
            invitation: {},
            expirationDateTime: 0,
            createdDateTime: 0,
            hasPassword: false,
            libreGraphPermissionsActions: [],
            rawJson: '{}',
            lastFetchedAt: 0,
            resource: this.fakeRelation(),
            drive: this.fakeRelation(),
            ...overwrite,
        };
    };

    fakeTagModel = (overwrite?: Partial<TagModel>): TagModel => {
        return {
            ...this.fakeModel(),
            tag: this.generateId(),
            rawJson: '{}',
            lastFetchedAt: 0,
            resourceTags: this.fakeQuery<ResourceTagModel>([]),
            ...overwrite,
        };
    };

    fakeResourceTagModel = (overwrite?: Partial<ResourceTagModel>): ResourceTagModel => {
        return {
            ...this.fakeModel(),
            resourceId: this.generateId(),
            tag: this.generateId(),
            resource: this.fakeRelation(),
            tagRecord: this.fakeRelation(),
            ...overwrite,
        };
    };

    fakeActivityModel = (overwrite?: Partial<ActivityModel>): ActivityModel => {
        return {
            ...this.fakeModel(),
            activityId: this.generateId(),
            times: {},
            template: {},
            rawJson: '{}',
            lastFetchedAt: 0,
            ...overwrite,
        };
    };

    fakeApplicationModel = (overwrite?: Partial<ApplicationModel>): ApplicationModel => {
        return {
            ...this.fakeModel(),
            applicationId: this.generateId(),
            displayName: 'Test Application',
            appRoles: [],
            rawJson: '{}',
            lastFetchedAt: 0,
            ...overwrite,
        };
    };

    fakeConfigModel = (overwrite?: Partial<ConfigModel>): ConfigModel => {
        return {
            ...this.fakeModel(),
            value: '',
            ...overwrite,
        };
    };

    fakeSystemModel = (overwrite?: Partial<SystemModel>): SystemModel => {
        return {
            ...this.fakeModel(),
            value: '',
            ...overwrite,
        };
    };

    fakeGroupModel = (overwrite?: Partial<GroupModel>): GroupModel => {
        return {
            ...this.fakeModel(),
            remoteId: this.generateId(),
            displayName: 'Test Group',
            description: '',
            groupTypes: [],
            members: [],
            membersOdataBind: [],
            rawJson: '{}',
            lastFetchedAt: 0,
            groupMemberships: this.fakeQuery<GroupMembershipModel>([]),
            membersList: this.fakeQuery<UserModel>([]),
            ...overwrite,
        };
    };

    fakeGroupMembershipModel = (overwrite?: Partial<GroupMembershipModel>): GroupMembershipModel => {
        return {
            ...this.fakeModel(),
            groupId: this.generateId(),
            userId: this.generateId(),
            role: '',
            rawJson: '{}',
            lastFetchedAt: 0,
            group: this.fakeRelation(),
            user: this.fakeRelation(),
            ...overwrite,
        };
    };

    fakePreferenceModel = (overwrite?: Partial<PreferenceModel>): PreferenceModel => {
        return {
            ...this.fakeModel(),
            category: '',
            name: '',
            userId: '',
            value: '',
            user: this.fakeRelation(),
            ...overwrite,
        };
    };

    fakeRoleModel = (overwrite?: Partial<RoleModel>): RoleModel => {
        return {
            ...this.fakeModel(),
            name: this.generateId(),
            permissions: [],
            ...overwrite,
        };
    };

    initMockEntities = () => {
        this.basicUser = this.fakeUser();
        this.basicUser.roles = 'system_user system_admin';
        this.basicRoles = {
            system_admin: this.fakeRole({
                name: 'system_admin',
                permissions: ['read-all:Setting', 'update-all:Setting'],
            }),
            system_user: this.fakeRole({name: 'system_user', permissions: ['read-all:Setting']}),
            team_admin: this.fakeRole({name: 'team_admin', permissions: []}),
            team_user: this.fakeRole({name: 'team_user', permissions: []}),
            channel_admin: this.fakeRole({name: 'channel_admin', permissions: []}),
            channel_user: this.fakeRole({name: 'channel_user', permissions: []}),
        };
    };

    tearDown = async (url?: string) => {
        this.basicUser = null;
        this.basicRoles = null;

        if (url) {
            await DatabaseManager.destroyServerDatabase(url);
        }
    };

    wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));
    tick = () => new Promise((r) => setImmediate(r));

    mockQuery = <T extends Model>(returnValue: T | T[]) => {
        return {
            fetch: async () => returnValue,
            observe: of$(returnValue),
        } as unknown as Query<T>;
    };
}

const TestHelper = new TestHelperSingleton();
export default TestHelper;
