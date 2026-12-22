import TestHelper from '@test/test_helper';
import DatabaseManager from '@plaatfm/core/database/manager';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

import {searchFiles} from '@plaatfm/core/commands/remote/search';

jest.mock('@plaatfm/core/utils/log');
jest.mock('@plaatfm/core/utils/errors');

const serverUrl = 'baseHandler.test.com';
const found = {resources: [TestHelper.fakeResource({id: 'fileid1', name: 'test.txt'})], totalResults: 1};

const mockClient = {
    search: jest.fn(),
};

beforeAll(() => {
    // @ts-ignore
    NetworkManager.getClient = () => mockClient;
});

beforeEach(async () => {
    jest.clearAllMocks();
    await DatabaseManager.init([serverUrl]);
});

afterEach(async () => {
    await DatabaseManager.destroyServerDatabase(serverUrl);
});

describe('searchFiles', () => {
    it('should search files successfully', async () => {
        mockClient.search.mockResolvedValue(found);

        const result = await searchFiles(serverUrl, 'test', 20);

        expect(mockClient.search).toHaveBeenCalledWith('test', 20);
        expect(result).toEqual({result: found});
    });

    it('should handle error during searchFiles', async () => {
        const error = new Error('Test error');
        mockClient.search.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await searchFiles(serverUrl, 'test');

        expect(mockClient.search).toHaveBeenCalledWith('test', undefined);
        expect(logDebug).toHaveBeenCalledWith('error on searchFiles', 'Full error message');
        expect(result).toEqual({error});
    });
});
