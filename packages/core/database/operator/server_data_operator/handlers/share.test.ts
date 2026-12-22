// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MM_TABLES} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';
import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import {transformShareRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/share';
import TestHelper from '@test/test_helper';

describe('*** Operator: Share Handlers tests ***', () => {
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

    it('=> handleShares: should write to the SHARE table', async () => {
        expect.assertions(2);

        const shares = [TestHelper.fakeShare({id: 'share-id-1', resource_id: 'res-id-1'})];

        await operator.handleShares({shares, prepareRecordsOnly: false});

        expect(spyOnHandleRecords).toHaveBeenCalledTimes(1);
        expect(spyOnHandleRecords).toHaveBeenCalledWith(
            {
                fieldName: 'id',
                createOrUpdateRawValues: shares,
                tableName: MM_TABLES.SERVER.SHARE,
                prepareRecordsOnly: false,
                transformer: transformShareRecord,
            },
            'handleShares',
        );
    });
});
