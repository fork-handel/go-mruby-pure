// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {OperationType} from '@plaatfm/core/constants/database';
import {transformConfigRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/config';
import {createTestConnection} from '@plaatfm/core/database/operator/utils/create_test_connection';
import TestHelper from '@test/test_helper';

describe('*** CONFIG Prepare Records Test ***', () => {
    it('=> transformConfigRecord: should return an array of type ConfigModel', async () => {
        expect.assertions(3);

        const database = await createTestConnection({databaseName: 'config_prepare_records', setActive: true});
        expect(database).toBeTruthy();

        const preparedRecords = await transformConfigRecord({
            action: OperationType.CREATE,
            database: database!,
            value: {
                record: undefined,
                raw: TestHelper.fakeConfig({id: 'Version', value: '1.0.0'}),
            },
        });

        expect(preparedRecords).toBeTruthy();
        expect(preparedRecords!.collection.table).toBe('Config');
    });
});
