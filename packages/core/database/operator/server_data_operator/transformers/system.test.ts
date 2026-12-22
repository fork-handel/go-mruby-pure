// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {OperationType} from '@plaatfm/core/constants/database';
import {transformSystemRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/system';
import {createTestConnection} from '@plaatfm/core/database/operator/utils/create_test_connection';
import TestHelper from '@test/test_helper';

describe('*** SYSTEM Prepare Records Test ***', () => {
    it('=> transformSystemRecord: should return an array of type SystemModel', async () => {
        expect.assertions(3);

        const database = await createTestConnection({databaseName: 'system_prepare_records', setActive: true});
        expect(database).toBeTruthy();

        const preparedRecords = await transformSystemRecord({
            action: OperationType.CREATE,
            database: database!,
            value: {
                record: undefined,
                raw: TestHelper.fakeSystem({id: 'currentUserId', value: 'user-id-1'}),
            },
        });

        expect(preparedRecords).toBeTruthy();
        expect(preparedRecords!.collection.table).toBe('System');
    });
});
