// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {OperationType} from '@plaatfm/core/constants/database';
import {transformGroupMembershipRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/group_membership';
import {createTestConnection} from '@plaatfm/core/database/operator/utils/create_test_connection';
import TestHelper from '@test/test_helper';

describe('*** GROUP_MEMBERSHIP Prepare Records Test ***', () => {
    it('=> transformGroupMembershipRecord: should return an array of type GroupMembershipModel', async () => {
        expect.assertions(3);

        const database = await createTestConnection({
            databaseName: 'group_membership_prepare_records',
            setActive: true,
        });
        expect(database).toBeTruthy();

        const preparedRecords = await transformGroupMembershipRecord({
            action: OperationType.CREATE,
            database: database!,
            value: {
                record: undefined,
                raw: TestHelper.fakeGroupMembership({group_id: 'group-id-1', user_id: 'user-id-1'}),
            },
        });

        expect(preparedRecords).toBeTruthy();
        expect(preparedRecords!.collection.table).toBe('GroupMembership');
    });
});
