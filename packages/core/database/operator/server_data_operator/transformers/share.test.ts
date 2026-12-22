// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {OperationType} from '@plaatfm/core/constants/database';
import {transformShareRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/share';
import {createTestConnection} from '@plaatfm/core/database/operator/utils/create_test_connection';
import TestHelper from '@test/test_helper';

describe('*** SHARE Prepare Records Test ***', () => {
    it('=> transformShareRecord: should return an array of type ShareModel', async () => {
        expect.assertions(3);

        const database = await createTestConnection({databaseName: 'share_prepare_records', setActive: true});
        expect(database).toBeTruthy();

        const preparedRecords = await transformShareRecord({
            action: OperationType.CREATE,
            database: database!,
            value: {
                record: undefined,
                raw: TestHelper.fakeShare({id: 'share-id-1', resource_id: 'resource-id-1', roles: ['viewer']}),
            },
        });

        expect(preparedRecords).toBeTruthy();
        expect(preparedRecords!.collection.table).toBe('Share');
    });
});
