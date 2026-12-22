// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MM_TABLES} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';
import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import {transformDriveRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/drive';
import TestHelper from '@test/test_helper';

describe('*** Operator: Drive Handlers tests ***', () => {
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

    it('=> handleDrives: should write to the DRIVE table', async () => {
        expect.assertions(2);

        const drives = [TestHelper.fakeDrive({id: 'drive-id-1', name: 'Drive', driveType: 'personal'})];

        await operator.handleDrives({drives, prepareRecordsOnly: false});

        expect(spyOnHandleRecords).toHaveBeenCalledTimes(1);
        expect(spyOnHandleRecords).toHaveBeenCalledWith(
            {
                fieldName: 'id',
                createOrUpdateRawValues: drives,
                tableName: MM_TABLES.SERVER.DRIVE,
                prepareRecordsOnly: false,
                transformer: transformDriveRecord,
            },
            'handleDrives',
        );
    });
});
