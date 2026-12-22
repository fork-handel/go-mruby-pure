import {MM_TABLES} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';
import TestHelper from '@test/test_helper';

const {RESOURCE} = MM_TABLES.SERVER;

describe('BaseDataOperator', () => {
    const serverUrl = 'https://race.example.com';

    beforeAll(async () => {
        await DatabaseManager.init([serverUrl]);
    });

    afterAll(async () => {
        await DatabaseManager.destroyServerDatabase(serverUrl);
    });

    it('serializes concurrent creates for the same id', async () => {
        const {operator, database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
        const raw = {id: 'r1', name: 'x', path: '/x', drive_id: 'd1'};

        await Promise.all([
            operator.handleResources({resources: [raw], prepareRecordsOnly: false}),
            operator.handleResources({resources: [raw], prepareRecordsOnly: false}),
        ]);

        const resources = await database.get(RESOURCE).query().fetch();
        expect(resources).toHaveLength(1);
        expect(warn.mock.calls.flat().join(' ')).not.toContain('Duplicate key');
        warn.mockRestore();
    });
});
