// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {MM_TABLES} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';
import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import {transformTagRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/tag';
import TestHelper from '@test/test_helper';

describe('*** Operator: Tag Handlers tests ***', () => {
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

    it('=> handleTags: should write to the TAG table', async () => {
        expect.assertions(2);

        const tags = [TestHelper.fakeTag({id: 'important', tag: 'important'})];

        await operator.handleTags({tags, prepareRecordsOnly: false});

        expect(spyOnHandleRecords).toHaveBeenCalledTimes(1);
        expect(spyOnHandleRecords).toHaveBeenCalledWith(
            {
                fieldName: 'id',
                createOrUpdateRawValues: tags,
                tableName: MM_TABLES.SERVER.TAG,
                prepareRecordsOnly: false,
                transformer: transformTagRecord,
            },
            'handleTags',
        );
    });
});
