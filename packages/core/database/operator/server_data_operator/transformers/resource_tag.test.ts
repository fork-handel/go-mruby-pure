// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {OperationType} from '@plaatfm/core/constants/database';
import {transformResourceTagRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/resource_tag';
import {createTestConnection} from '@plaatfm/core/database/operator/utils/create_test_connection';
import TestHelper from '@test/test_helper';

describe('*** RESOURCE_TAG Prepare Records Test ***', () => {
    it('=> transformResourceTagRecord: should return an array of type ResourceTagModel', async () => {
        expect.assertions(3);

        const database = await createTestConnection({databaseName: 'resource_tag_prepare_records', setActive: true});
        expect(database).toBeTruthy();

        const preparedRecords = await transformResourceTagRecord({
            action: OperationType.CREATE,
            database: database!,
            value: {
                record: undefined,
                raw: TestHelper.fakeResourceTag({resource_id: 'resource-id-1', tag: 'important'}),
            },
        });

        expect(preparedRecords).toBeTruthy();
        expect(preparedRecords!.collection.table).toBe('ResourceTag');
    });
});
