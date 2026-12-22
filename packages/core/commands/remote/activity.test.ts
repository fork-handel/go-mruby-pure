import {MM_TABLES} from '@plaatfm/core/constants/database';
import TestHelper from '@test/test_helper';
import DatabaseManager from '@plaatfm/core/database/manager';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

import {fetchActivities} from '@plaatfm/core/commands/remote/activity';

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import type {Database} from '@nozbe/watermelondb';

jest.mock('@plaatfm/core/utils/log');
jest.mock('@plaatfm/core/utils/errors');

const serverUrl = 'baseHandler.test.com';
let database: Database;
let operator: ServerDataOperator;

const mockClient = {
    getActivities: jest.fn(),
};

beforeAll(() => {
    // @ts-ignore
    NetworkManager.getClient = () => mockClient;
});

beforeEach(async () => {
    jest.clearAllMocks();
    await DatabaseManager.init([serverUrl]);
    ({database, operator} = DatabaseManager.serverDatabases[serverUrl]!);
});

afterEach(async () => {
    await DatabaseManager.destroyServerDatabase(serverUrl);
});

describe('fetchActivities', () => {
    it('should fetch activities successfully', async () => {
        const activity = TestHelper.fakeActivity({id: 'a1'});
        mockClient.getActivities.mockResolvedValue([activity]);

        const result = await fetchActivities(serverUrl, 'itemid:1');

        expect(mockClient.getActivities).toHaveBeenCalledWith('itemid:1', undefined);
        expect(result).toEqual({activities: [activity]});
        expect(await database.get(MM_TABLES.SERVER.ACTIVITY).query().fetch()).toHaveLength(1);
    });

    it('should handle error during fetchActivities', async () => {
        const error = new Error('Test error');
        mockClient.getActivities.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchActivities(serverUrl, 'itemid:1');

        expect(mockClient.getActivities).toHaveBeenCalledWith('itemid:1', undefined);
        expect(logDebug).toHaveBeenCalledWith('error on fetchActivities', 'Full error message');
        expect(result).toEqual({error});
    });
});
