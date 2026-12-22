// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MM_TABLES} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';
import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import {transformActivityRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/activity';
import TestHelper from '@test/test_helper';

describe('*** Operator: Activity Handlers tests ***', () => {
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

    it('=> handleActivities: should write to the ACTIVITY table', async () => {
        expect.assertions(2);

        const activities = [TestHelper.fakeActivity({id: 'activity-id-1'})];

        await operator.handleActivities({activities, prepareRecordsOnly: false});

        expect(spyOnHandleRecords).toHaveBeenCalledTimes(1);
        expect(spyOnHandleRecords).toHaveBeenCalledWith(
            {
                fieldName: 'id',
                createOrUpdateRawValues: activities,
                tableName: MM_TABLES.SERVER.ACTIVITY,
                prepareRecordsOnly: false,
                transformer: transformActivityRecord,
            },
            'handleActivities',
        );
    });
});
