// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import DatabaseManager from '@plaatfm/core/database/manager';
import TestHelper from '@test/test_helper';
import {transformConfigRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/config';
import {transformSystemRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/system';

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator/index';

describe('*** DataOperator: Base Handlers tests ***', () => {
    let operator: ServerDataOperator;
    beforeAll(async () => {
        await DatabaseManager.init(['baseHandler.test.com']);
        operator = DatabaseManager.serverDatabases['baseHandler.test.com']!.operator;
    });

    afterAll(async () => {
        await DatabaseManager.destroyServerDatabase('baseHandler.test.com');
    });

    it('=> HandleSystem: should write to the SYSTEM table', async () => {
        expect.assertions(1);

        const spyOnHandleRecords = jest.spyOn(operator, 'handleRecords');

        const systems = [{id: 'system-1', value: 'system-1'}];

        await operator.handleSystem({
            systems,
            prepareRecordsOnly: false,
        });

        expect(spyOnHandleRecords).toHaveBeenCalledWith(
            {
                fieldName: 'id',
                transformer: transformSystemRecord,
                createOrUpdateRawValues: systems,
                tableName: 'System',
                prepareRecordsOnly: false,
            },
            'handleSystem',
        );
    });

    it('=> HandleConfig: should write to the CONFIG table', async () => {
        expect.assertions(1);

        const spyOnHandleRecords = jest.spyOn(operator, 'handleRecords');

        const configs = [{id: 'config-1', value: 'config-1'}];
        const configsToDelete = [{id: 'toDelete', value: 'toDelete'}];

        await operator.handleConfigs({
            configs,
            configsToDelete,
            prepareRecordsOnly: false,
        });

        expect(spyOnHandleRecords).toHaveBeenCalledWith(
            {
                fieldName: 'id',
                transformer: transformConfigRecord,
                createOrUpdateRawValues: configs,
                tableName: 'Config',
                prepareRecordsOnly: false,
                deleteRawValues: configsToDelete,
            },
            'handleConfigs',
        );
    });

    it('=> No table name: should not call execute if tableName is invalid', async () => {
        expect.assertions(3);

        const appDatabase = DatabaseManager.appDatabase?.database;
        const appOperator = DatabaseManager.appDatabase?.operator;
        expect(appDatabase).toBeTruthy();
        expect(appOperator).toBeTruthy();

        await expect(
            operator?.handleRecords(
                {
                    fieldName: 'invalidField',
                    tableName: 'INVALID_TABLE_NAME',
                    transformer: transformSystemRecord,
                    createOrUpdateRawValues: [{id: 'tos-1', value: '1'}],
                    prepareRecordsOnly: false,
                },
                'test',
            ),
        ).rejects.toThrow(Error);
    });
});
