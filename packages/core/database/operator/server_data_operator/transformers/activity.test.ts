// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {OperationType} from '@plaatfm/core/constants/database';
import {transformActivityRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/activity';
import {createTestConnection} from '@plaatfm/core/database/operator/utils/create_test_connection';
import TestHelper from '@test/test_helper';

describe('*** ACTIVITY Prepare Records Test ***', () => {
    it('=> transformActivityRecord: should return an array of type ActivityModel', async () => {
        expect.assertions(3);

        const database = await createTestConnection({databaseName: 'activity_prepare_records', setActive: true});
        expect(database).toBeTruthy();

        const preparedRecords = await transformActivityRecord({
            action: OperationType.CREATE,
            database: database!,
            value: {
                record: undefined,
                raw: TestHelper.fakeActivity({
                    id: 'activity-id-1',
                    times: {recordedTime: '2026-01-01T00:00:00Z'},
                    template: {message: 'test'},
                }),
            },
        });

        expect(preparedRecords).toBeTruthy();
        expect(preparedRecords!.collection.table).toBe('Activity');
    });
});
