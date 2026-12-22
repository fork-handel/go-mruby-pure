// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {OperationType} from '@plaatfm/core/constants/database';
import {transformTagRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/tag';
import {createTestConnection} from '@plaatfm/core/database/operator/utils/create_test_connection';
import TestHelper from '@test/test_helper';

describe('*** TAG Prepare Records Test ***', () => {
    it('=> transformTagRecord: should return an array of type TagModel', async () => {
        expect.assertions(3);

        const database = await createTestConnection({databaseName: 'tag_prepare_records', setActive: true});
        expect(database).toBeTruthy();

        const preparedRecords = await transformTagRecord({
            action: OperationType.CREATE,
            database: database!,
            value: {
                record: undefined,
                raw: TestHelper.fakeTag({id: 'important', tag: 'important'}),
            },
        });

        expect(preparedRecords).toBeTruthy();
        expect(preparedRecords!.collection.table).toBe('Tag');
    });
});
