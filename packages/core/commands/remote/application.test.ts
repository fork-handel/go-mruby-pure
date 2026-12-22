import TestHelper from '@test/test_helper';
import DatabaseManager from '@plaatfm/core/database/manager';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {queryAllApplications} from '@plaatfm/core/queries/servers/application';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

import {fetchApplicationById, fetchApplications} from '@plaatfm/core/commands/remote/application';

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import type {Database} from '@nozbe/watermelondb';

jest.mock('@plaatfm/core/utils/log');
jest.mock('@plaatfm/core/utils/errors');

const serverUrl = 'baseHandler.test.com';
let database: Database;
let operator: ServerDataOperator;

const mockClient = {
    getApplications: jest.fn(),
    getApplication: jest.fn(),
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

describe('fetchApplications', () => {
    it('should fetch applications successfully', async () => {
        const application = TestHelper.fakeApplication({id: 'app1', displayName: 'App'});
        mockClient.getApplications.mockResolvedValue([application]);

        const result = await fetchApplications(serverUrl);

        expect(mockClient.getApplications).toHaveBeenCalledWith();
        expect(result).toEqual({applications: [application]});
        expect((await queryAllApplications(database).fetch()).map((app) => app.id)).toEqual(['app1']);
    });

    it('should prune applications the server no longer reports', async () => {
        await operator.handleApplications({
            applications: [TestHelper.fakeApplication({id: 'app2'})],
            prepareRecordsOnly: false,
        });
        mockClient.getApplications.mockResolvedValue([{id: 'app1'}]);

        const result = await fetchApplications(serverUrl);

        expect(mockClient.getApplications).toHaveBeenCalledWith();
        expect(result.error).toBeUndefined();
        expect((await queryAllApplications(database).fetch()).map((app) => app.id)).toEqual(['app1']);
    });

    it('should handle error during fetchApplications', async () => {
        const error = new Error('Test error');
        mockClient.getApplications.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchApplications(serverUrl);

        expect(mockClient.getApplications).toHaveBeenCalledWith();
        expect(logDebug).toHaveBeenCalledWith('error on fetchApplications', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('fetchApplicationById', () => {
    it('should fetch an application successfully', async () => {
        mockClient.getApplication.mockResolvedValue({id: 'app1'});

        const result = await fetchApplicationById(serverUrl, 'app1');

        expect(mockClient.getApplication).toHaveBeenCalledWith('app1');
        expect(result).toEqual({application: {id: 'app1'}});
        expect((await queryAllApplications(database).fetch()).map((app) => app.id)).toEqual(['app1']);
    });

    it('should handle error during fetchApplicationById', async () => {
        const error = new Error('Test error');
        mockClient.getApplication.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchApplicationById(serverUrl, 'app1');

        expect(mockClient.getApplication).toHaveBeenCalledWith('app1');
        expect(logDebug).toHaveBeenCalledWith('error on fetchApplicationById', 'Full error message');
        expect(result).toEqual({error});
    });
});
