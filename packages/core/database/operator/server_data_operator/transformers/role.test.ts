import {OperationType} from '@plaatfm/core/constants/database';
import {transformRoleRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/role';
import {createTestConnection} from '@plaatfm/core/database/operator/utils/create_test_connection';
import TestHelper from '@test/test_helper';

describe('*** ROLE Prepare Records Test ***', () => {
    it('=> transformRoleRecord: should return an array of type RoleModel', async () => {
        expect.assertions(3);

        const database = await createTestConnection({databaseName: 'role_prepare_records', setActive: true});
        expect(database).toBeTruthy();

        const preparedRecords = await transformRoleRecord({
            action: OperationType.CREATE,
            database: database!,
            value: {
                record: undefined,
                raw: TestHelper.fakeRole({name: 'system_admin', permissions: ['read-all:Setting']}),
            },
        });

        expect(preparedRecords).toBeTruthy();
        expect(preparedRecords!.collection.table).toBe('Role');
    });
});
