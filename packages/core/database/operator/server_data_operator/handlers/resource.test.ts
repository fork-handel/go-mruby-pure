// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MM_TABLES} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';
import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import {transformResourceRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/resource';
import TestHelper from '@test/test_helper';

describe('*** Operator: Resource Handlers tests ***', () => {
    let operator: ServerDataOperator;
    let spyOnHandleRecords: jest.SpyInstance;
    beforeAll(async () => {
        await DatabaseManager.init(['baseHandler.test.com']);
        operator = DatabaseManager.serverDatabases['baseHandler.test.com']!.operator;
        spyOnHandleRecords = jest.spyOn(operator, 'handleRecords');
    });

    beforeEach(() => {
        jest.clearAllMocks();
    });

    afterAll(async () => {
        await DatabaseManager.destroyServerDatabase('baseHandler.test.com');
    });

    it('=> handleResources: should write to the RESOURCE table', async () => {
        expect.assertions(2);

        const resources = [TestHelper.fakeResource({id: 'res-id-1', name: 'file.txt'})];

        await operator.handleResources({resources, prepareRecordsOnly: false});

        expect(spyOnHandleRecords).toHaveBeenCalledTimes(1);
        expect(spyOnHandleRecords).toHaveBeenCalledWith(
            {
                fieldName: 'id',
                createOrUpdateRawValues: resources,
                tableName: MM_TABLES.SERVER.RESOURCE,
                prepareRecordsOnly: false,
                transformer: transformResourceRecord,
            },
            'handleResources',
        );
    });
});
