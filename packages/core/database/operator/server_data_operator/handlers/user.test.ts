// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MM_TABLES} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';
import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import {transformUserRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/user';
import TestHelper from '@test/test_helper';

describe('*** Operator: User Handlers tests ***', () => {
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

    it('=> handleUsers: should write to the USER table', async () => {
        expect.assertions(2);

        const users = [TestHelper.fakeUser({id: 'user-id-1', displayName: 'Test User'})];

        await operator.handleUsers({users, prepareRecordsOnly: false});

        expect(spyOnHandleRecords).toHaveBeenCalledTimes(1);
        expect(spyOnHandleRecords).toHaveBeenCalledWith(
            {
                fieldName: 'id',
                createOrUpdateRawValues: users,
                tableName: MM_TABLES.SERVER.USER,
                prepareRecordsOnly: false,
                transformer: transformUserRecord,
            },
            'handleUsers',
        );
    });
});
