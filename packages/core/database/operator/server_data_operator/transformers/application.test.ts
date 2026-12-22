// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {OperationType} from '@plaatfm/core/constants/database';
import {transformApplicationRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/application';
import {createTestConnection} from '@plaatfm/core/database/operator/utils/create_test_connection';
import TestHelper from '@test/test_helper';

describe('*** APPLICATION Prepare Records Test ***', () => {
    it('=> transformApplicationRecord: should return an array of type ApplicationModel', async () => {
        expect.assertions(3);

        const database = await createTestConnection({databaseName: 'application_prepare_records', setActive: true});
        expect(database).toBeTruthy();

        const preparedRecords = await transformApplicationRecord({
            action: OperationType.CREATE,
            database: database!,
            value: {
                record: undefined,
                raw: TestHelper.fakeApplication({id: 'app-id-1', displayName: 'App'}),
            },
        });

        expect(preparedRecords).toBeTruthy();
        expect(preparedRecords!.collection.table).toBe('Application');
    });
});
