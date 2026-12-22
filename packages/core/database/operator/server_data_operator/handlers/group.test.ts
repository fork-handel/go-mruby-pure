// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MM_TABLES} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';
import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import {transformGroupRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/group';
import TestHelper from '@test/test_helper';

describe('*** Operator: Group Handlers tests ***', () => {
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

    it('=> handleGroups: should write to the GROUP table', async () => {
        expect.assertions(2);

        const groups = [TestHelper.fakeGroup({id: 'group-id-1', displayName: 'Test Group'})];

        await operator.handleGroups({groups, prepareRecordsOnly: false});

        expect(spyOnHandleRecords).toHaveBeenCalledTimes(1);
        expect(spyOnHandleRecords).toHaveBeenCalledWith(
            {
                fieldName: 'id',
                createOrUpdateRawValues: groups,
                tableName: MM_TABLES.SERVER.GROUP,
                prepareRecordsOnly: false,
                transformer: transformGroupRecord,
            },
            'handleGroups',
        );
    });
});
