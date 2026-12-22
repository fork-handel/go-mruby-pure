// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MM_TABLES} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';
import TestHelper from '@test/test_helper';

import {
    isHasManyAssociation,
    prepareDestroyPermanentlyChildrenAssociatedRecords,
} from '@plaatfm/core/database/operator/utils/general';

import type {AssociationInfo} from '@nozbe/watermelondb/Model';

describe('isHasManyAssociation', () => {
    it('should return true for a valid has_many association', () => {
        const association: AssociationInfo = {
            type: 'has_many',
            foreignKey: 'user_id',
        };

        expect(isHasManyAssociation(association)).toBe(true);
    });

    it('should return false for an association without type "has_many"', () => {
        const association: AssociationInfo = {
            type: 'belongs_to',
            key: 'user_id',
        };

        expect(isHasManyAssociation(association)).toBe(false);
    });

    it('should return false for an association without a foreignKey', () => {
        // @ts-expect-error foreginKey is missing
        const association: AssociationInfo = {
            type: 'has_many',
        };

        expect(isHasManyAssociation(association)).toBe(false);
    });

    it('should return false for an invalid association object', () => {
        const association = {
            type: 'has_many',
        };

        expect(isHasManyAssociation(association as AssociationInfo)).toBe(false);
    });
});

describe('prepareDestroyPermanentlyChildrenAssociatedRecords', () => {
    beforeEach(async () => {
        await DatabaseManager.init(['test.server.com']);
    });

    afterEach(async () => {
        await DatabaseManager.destroyServerDatabase('test.server.com');
    });

    it('should handle empty records array', async () => {
        const result = await prepareDestroyPermanentlyChildrenAssociatedRecords([]);

        expect(result).toEqual([]);
    });

    it('should recurse has_many children without duplicates and include user preferences', async () => {
        await DatabaseManager.init(['https://general-children-cascade.example.com']);
        const {database, operator} = DatabaseManager.serverDatabases['https://general-children-cascade.example.com']!;

        await operator.handleUsers({users: [{id: 'u1', displayName: 'Alice'}], prepareRecordsOnly: false});
        await operator.handlePreferences({
            preferences: [{category: 'theme', name: 'dark', user_id: 'u1', value: 'dark'}],
            prepareRecordsOnly: false,
        });
        await operator.handleDrives({
            drives: [{id: 'drive-1', name: 'Drive', owner: {user: {id: 'u1'}}}],
            prepareRecordsOnly: false,
        });
        await operator.handleResources({
            resources: [{id: 'res-1', name: 'file.txt', parentReference: {driveId: 'drive-1', path: '/'}}],
            prepareRecordsOnly: false,
        });
        await operator.handleShares({
            shares: [{id: 'share-1', drive_id: 'drive-1', resource_id: 'res-1'}],
            prepareRecordsOnly: false,
        });

        const user = await database.get(MM_TABLES.SERVER.USER).find('u1');
        const children = await prepareDestroyPermanentlyChildrenAssociatedRecords([user]);
        const ids = children.map((record) => record.id).sort();

        // A share is reachable through both Drive.shares and Resource.shares;
        // it must be prepared only once.
        expect(ids).toEqual(['drive-1', 'res-1', 'share-1', 'theme-dark']);
        await DatabaseManager.destroyServerDatabase('https://general-children-cascade.example.com');
    });
});
