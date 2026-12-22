// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MM_TABLES} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';
import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import {transformApplicationRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/application';
import TestHelper from '@test/test_helper';

describe('*** Operator: Application Handlers tests ***', () => {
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

    it('=> handleApplications: should write to the APPLICATION table', async () => {
        expect.assertions(2);

        const applications = [TestHelper.fakeApplication({id: 'app-id-1', displayName: 'App'})];

        await operator.handleApplications({applications, prepareRecordsOnly: false});

        expect(spyOnHandleRecords).toHaveBeenCalledTimes(1);
        expect(spyOnHandleRecords).toHaveBeenCalledWith(
            {
                fieldName: 'id',
                createOrUpdateRawValues: applications,
                tableName: MM_TABLES.SERVER.APPLICATION,
                prepareRecordsOnly: false,
                transformer: transformApplicationRecord,
            },
            'handleApplications',
        );
    });
});
