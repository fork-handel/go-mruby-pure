import DatabaseManager from '@plaatfm/core/database/manager';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

import {fetchSessionAttributesManifest} from '@plaatfm/core/commands/remote/session_attributes';

jest.mock('@plaatfm/core/utils/log');
jest.mock('@plaatfm/core/utils/errors');

const serverUrl = 'https://chat.example.com';
const manifest: SAField[] = [{name: 'os_platform', type: 'string', ttl_seconds: 0, grace_period_seconds: 0}];

const mockClient = {
    getSessionAttributesManifest: jest.fn(),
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

describe('fetchSessionAttributesManifest', () => {
    it('should fetch the session attributes manifest successfully', async () => {
        mockClient.getSessionAttributesManifest.mockResolvedValue(manifest);

        const result = await fetchSessionAttributesManifest(serverUrl);

        expect(mockClient.getSessionAttributesManifest).toHaveBeenCalledWith();
        expect(result).toEqual({manifest});
    });

    it('should handle error during fetchSessionAttributesManifest', async () => {
        const error = new Error('Test error');
        mockClient.getSessionAttributesManifest.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchSessionAttributesManifest(serverUrl);

        expect(mockClient.getSessionAttributesManifest).toHaveBeenCalledWith();
        expect(logDebug).toHaveBeenCalledWith('error on fetchSessionAttributesManifest', 'Full error message');
        expect(result).toEqual({error});
    });
});
