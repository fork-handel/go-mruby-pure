// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MM_TABLES} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';
import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import TestHelper from '@test/test_helper';
import {getDriveById, prepareDeleteDrive} from '@plaatfm/core/queries/servers/drive';
import {getGroupById, prepareDeleteGroup} from '@plaatfm/core/queries/servers/group';
import {getResourceById, prepareDeleteResource} from '@plaatfm/core/queries/servers/resource';
import {getTagById, prepareDeleteTag} from '@plaatfm/core/queries/servers/tag';
import {getUserById, prepareDeleteUser} from '@plaatfm/core/queries/servers/user';

import type {Database, Model} from '@nozbe/watermelondb';

const {DRIVE, GROUP, GROUP_MEMBERSHIP, PREFERENCE, RESOURCE, RESOURCE_TAG, SHARE, TAG, USER} = MM_TABLES.SERVER;

const preparedKeys = (records: Model[]) =>
    records.map((record) => `${(record.constructor as typeof Model).table}:${record.id}`).sort();

async function tableIds(database: Database, table: string): Promise<string[]> {
    const records = (await database.get(table).query().fetch()) as Model[];
    return records.map((record) => record.id).sort();
}

async function snapshot(database: Database): Promise<Record<string, string[]>> {
    const result: Record<string, string[]> = {};
    for (const table of Object.values(MM_TABLES.SERVER)) {
        result[table] = await tableIds(database, table);
    }
    return result;
}

function remaining(rows: Partial<Record<string, string[]>>): Record<string, string[]> {
    const result: Record<string, string[]> = {};
    for (const table of Object.values(MM_TABLES.SERVER)) {
        result[table] = (rows[table] ?? []).sort();
    }
    return result;
}

describe('deletion cascades delete exactly the dependent rows', () => {
    let database: Database;
    let operator: ServerDataOperator;
    const serverUrl = 'baseHandler.test.com';

    beforeEach(async () => {
        await DatabaseManager.init([serverUrl]);
        ({database, operator} = DatabaseManager.serverDatabases[serverUrl]!);
    });

    afterEach(async () => {
        await DatabaseManager.destroyServerDatabase(serverUrl);
    });

    it('prepareDeleteDrive removes only the drive, its resources, shares, and resource tags', async () => {
        await operator.handleDrives({
            drives: [
                {id: 'drive-1', name: 'Target'},
                {id: 'drive-2', name: 'Control'},
            ],
            prepareRecordsOnly: false,
        });
        await operator.handleResources({
            resources: [
                {id: 'r1', name: 'one.txt', parentReference: {driveId: 'drive-1', path: '/'}},
                {id: 'r2', name: 'two.txt', parentReference: {driveId: 'drive-1', path: '/'}},
                {id: 'r3', name: 'control.txt', parentReference: {driveId: 'drive-2', path: '/'}},
            ],
            prepareRecordsOnly: false,
        });
        await operator.handleShares({
            shares: [
                {id: 's-both', drive_id: 'drive-1', resource_id: 'r1'},
                {id: 's-drive', drive_id: 'drive-1', resource_id: ''},
                {id: 's-resource', resource_id: 'r2'},
                {id: 's-control', drive_id: 'drive-2', resource_id: 'r3'},
            ],
            prepareRecordsOnly: false,
        });
        await operator.handleResourceTags({
            resourceTags: [
                {resource_id: 'r1', tag: 'tag-1'},
                {resource_id: 'r2', tag: 'tag-2'},
                {resource_id: 'r3', tag: 'tag-1'},
            ],
            prepareRecordsOnly: false,
        });

        const drive = await getDriveById(database, 'drive-1');
        const records = await prepareDeleteDrive(drive!);

        expect(preparedKeys(records)).toEqual(
            [
                'Drive:drive-1',
                'Resource:r1',
                'Resource:r2',
                'Share:s-both',
                'Share:s-drive',
                'Share:s-resource',
                'ResourceTag:r1-tag-1',
                'ResourceTag:r2-tag-2',
            ].sort(),
        );

        await operator.batchRecords(records, 'deletion-cascade-drive');

        expect(await snapshot(database)).toEqual(
            remaining({
                Drive: ['drive-2'],
                Resource: ['r3'],
                Share: ['s-control'],
                ResourceTag: ['r3-tag-1'],
            }),
        );
    });

    it('prepareDeleteResource removes only the resource, its shares, and its resource tags', async () => {
        await operator.handleDrives({
            drives: [{id: 'drive-1', name: 'Drive'}],
            prepareRecordsOnly: false,
        });
        await operator.handleResources({
            resources: [
                {id: 'r1', name: 'target.txt', parentReference: {driveId: 'drive-1', path: '/'}},
                {id: 'r2', name: 'control.txt', parentReference: {driveId: 'drive-1', path: '/'}},
            ],
            prepareRecordsOnly: false,
        });
        await operator.handleShares({
            shares: [
                {id: 's1', drive_id: 'drive-1', resource_id: 'r1'},
                {id: 's2', drive_id: 'drive-1', resource_id: 'r2'},
            ],
            prepareRecordsOnly: false,
        });
        await operator.handleResourceTags({
            resourceTags: [
                {resource_id: 'r1', tag: 'tag-1'},
                {resource_id: 'r2', tag: 'tag-1'},
            ],
            prepareRecordsOnly: false,
        });

        const resource = await getResourceById(database, 'r1');
        const records = await prepareDeleteResource(resource!);

        expect(preparedKeys(records)).toEqual(['Resource:r1', 'Share:s1', 'ResourceTag:r1-tag-1'].sort());

        await operator.batchRecords(records, 'deletion-cascade-resource');

        expect(await snapshot(database)).toEqual(
            remaining({
                Drive: ['drive-1'],
                Resource: ['r2'],
                Share: ['s2'],
                ResourceTag: ['r2-tag-1'],
            }),
        );
    });

    it('prepareDeleteTag removes the tag and every resource tag using that tag, but not other tags', async () => {
        await operator.handleResources({
            resources: [
                {id: 'r1', name: 'one.txt', parentReference: {driveId: 'drive-1', path: '/'}},
                {id: 'r2', name: 'two.txt', parentReference: {driveId: 'drive-1', path: '/'}},
            ],
            prepareRecordsOnly: false,
        });
        await operator.handleTags({
            tags: [
                {id: 'work', tag: 'work'},
                {id: 'home', tag: 'home'},
            ],
            prepareRecordsOnly: false,
        });
        await operator.handleResourceTags({
            resourceTags: [
                {resource_id: 'r1', tag: 'work'},
                {resource_id: 'r1', tag: 'home'},
                {resource_id: 'r2', tag: 'work'},
            ],
            prepareRecordsOnly: false,
        });

        const tag = await getTagById(database, 'work');
        const records = await prepareDeleteTag(tag!);

        expect(preparedKeys(records)).toEqual(['Tag:work', 'ResourceTag:r1-work', 'ResourceTag:r2-work'].sort());

        await operator.batchRecords(records, 'deletion-cascade-tag');

        expect(await snapshot(database)).toEqual(
            remaining({
                Resource: ['r1', 'r2'],
                Tag: ['home'],
                ResourceTag: ['r1-home'],
            }),
        );
    });

    it('prepareDeleteGroup removes the group and its memberships, but not other groups or users', async () => {
        await operator.handleGroups({
            groups: [
                {id: 'g1', displayName: 'Target'},
                {id: 'g2', displayName: 'Control'},
            ],
            prepareRecordsOnly: false,
        });
        await operator.handleUsers({
            users: [
                {id: 'u1', displayName: 'Alice'},
                {id: 'u2', displayName: 'Bob'},
            ],
            prepareRecordsOnly: false,
        });
        await operator.handleGroupMemberships({
            groupMemberships: [
                {id: 'g1-u1', group_id: 'g1', user_id: 'u1'},
                {id: 'g1-u2', group_id: 'g1', user_id: 'u2'},
                {id: 'g2-u1', group_id: 'g2', user_id: 'u1'},
            ],
            prepareRecordsOnly: false,
        });

        const group = await getGroupById(database, 'g1');
        const records = await prepareDeleteGroup(group!);

        expect(preparedKeys(records)).toEqual(['Group:g1', 'GroupMembership:g1-u1', 'GroupMembership:g1-u2'].sort());

        await operator.batchRecords(records, 'deletion-cascade-group');

        expect(await snapshot(database)).toEqual(
            remaining({
                Group: ['g2'],
                GroupMembership: ['g2-u1'],
                User: ['u1', 'u2'],
            }),
        );
    });

    it('prepareDeleteUser removes its memberships, preferences, owned drives, and drive children, but leaves unrelated records', async () => {
        await operator.handleUsers({
            users: [
                {id: 'u1', displayName: 'Target'},
                {id: 'u2', displayName: 'Control'},
            ],
            prepareRecordsOnly: false,
        });
        await operator.handleGroups({
            groups: [
                {id: 'g1', displayName: 'G1'},
                {id: 'g2', displayName: 'G2'},
            ],
            prepareRecordsOnly: false,
        });
        await operator.handleGroupMemberships({
            groupMemberships: [
                {id: 'g1-u1', group_id: 'g1', user_id: 'u1'},
                {id: 'g2-u1', group_id: 'g2', user_id: 'u1'},
                {id: 'g1-u2', group_id: 'g1', user_id: 'u2'},
                {id: 'g2-u2', group_id: 'g2', user_id: 'u2'},
            ],
            prepareRecordsOnly: false,
        });
        await operator.handlePreferences({
            preferences: [
                {category: 'theme', name: 'dark', user_id: 'u1', value: 'dark'},
                {category: 'locale', name: 'de', user_id: 'u1', value: 'de'},
                {category: 'theme', name: 'light', user_id: 'u2', value: 'light'},
                {category: 'locale', name: 'en', user_id: 'u2', value: 'en'},
            ],
            prepareRecordsOnly: false,
        });
        await operator.handleDrives({
            drives: [
                {id: 'drive-1', name: 'Owned by target', owner: {user: {id: 'u1'}}},
                {id: 'drive-2', name: 'Owned by control', owner: {user: {id: 'u2'}}},
            ],
            prepareRecordsOnly: false,
        });
        await operator.handleResources({
            resources: [
                {id: 'r1', name: 'target.txt', parentReference: {driveId: 'drive-1', path: '/'}},
                {id: 'r2', name: 'control.txt', parentReference: {driveId: 'drive-2', path: '/'}},
            ],
            prepareRecordsOnly: false,
        });
        await operator.handleShares({
            shares: [
                {id: 's-both', drive_id: 'drive-1', resource_id: 'r1'},
                {id: 's-drive-only', drive_id: 'drive-1', resource_id: ''},
                {id: 's-resource-only', resource_id: 'r1'},
                {id: 's-control', drive_id: 'drive-2', resource_id: 'r2'},
            ],
            prepareRecordsOnly: false,
        });
        await operator.handleResourceTags({
            resourceTags: [
                {resource_id: 'r1', tag: 'tag-1'},
                {resource_id: 'r2', tag: 'tag-1'},
            ],
            prepareRecordsOnly: false,
        });

        const user = await getUserById(database, 'u1');
        const records = await prepareDeleteUser(user!);

        expect(preparedKeys(records)).toEqual(
            [
                'User:u1',
                'GroupMembership:g1-u1',
                'GroupMembership:g2-u1',
                'Preference:locale-de',
                'Preference:theme-dark',
                'Drive:drive-1',
                'Resource:r1',
                'Share:s-both',
                'Share:s-drive-only',
                'Share:s-resource-only',
                'ResourceTag:r1-tag-1',
            ].sort(),
        );

        await operator.batchRecords(records, 'deletion-cascade-user');

        expect(await snapshot(database)).toEqual(
            remaining({
                User: ['u2'],
                Group: ['g1', 'g2'],
                GroupMembership: ['g1-u2', 'g2-u2'],
                Preference: ['locale-en', 'theme-light'],
                Drive: ['drive-2'],
                Resource: ['r2'],
                Share: ['s-control'],
                ResourceTag: ['r2-tag-1'],
            }),
        );
    });
});
