// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {OperationType} from '@plaatfm/core/constants/database';
import {transformGroupRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/group';
import {createTestConnection} from '@plaatfm/core/database/operator/utils/create_test_connection';
import TestHelper from '@test/test_helper';

describe('*** GROUP Prepare Records Test ***', () => {
    it('=> transformGroupRecord: should return an array of type GroupModel', async () => {
        expect.assertions(3);

        const database = await createTestConnection({databaseName: 'group_prepare_records', setActive: true});
        expect(database).toBeTruthy();

        const preparedRecords = await transformGroupRecord({
            action: OperationType.CREATE,
            database: database!,
            value: {
                record: undefined,
                raw: TestHelper.fakeGroup({id: 'group-id-1', description: 'desc'}),
            },
        });

        expect(preparedRecords).toBeTruthy();
        expect(preparedRecords!.collection.table).toBe('Group');
    });
});
