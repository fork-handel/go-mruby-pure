import {MM_TABLES} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';
import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import {transformRoleRecord} from '@plaatfm/core/database/operator/server_data_operator/transformers/role';
import TestHelper from '@test/test_helper';

describe('*** Operator: Role Handlers tests ***', () => {
    let operator: ServerDataOperator;
    let spyOnHandleRecords: jest.SpyInstance;
    beforeAll(async () => {
        await DatabaseManager.init(['baseHandler.test.com']);
        operator = DatabaseManager.serverDatabases['baseHandler.test.com']!.operator;
        spyOnHandleRecords = jest.spyOn(operator, 'handleRecords');
    });

    beforeEach(() => {
        jest.clearAllMocks();
    });

    afterAll(async () => {
        await DatabaseManager.destroyServerDatabase('baseHandler.test.com');
    });

    it('=> handleRole: should write to the ROLE table', async () => {
        expect.assertions(2);

        const roles = [TestHelper.fakeRole({name: 'system_admin', permissions: ['read-all:Setting']})];

        await operator.handleRole({roles, prepareRecordsOnly: false});

        expect(spyOnHandleRecords).toHaveBeenCalledTimes(1);
        expect(spyOnHandleRecords).toHaveBeenCalledWith(
            {
                fieldName: 'name',
                createOrUpdateRawValues: roles,
                tableName: MM_TABLES.SERVER.ROLE,
                prepareRecordsOnly: false,
                transformer: transformRoleRecord,
            },
            'handleRole',
        );
    });
});
