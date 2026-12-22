import {fetchAppEntryData} from '@plaatfm/core/commands/remote/entry';
import DatabaseManager from '@plaatfm/core/database/manager';
import {
    fetchFavorites,
    fetchResourcesByPath,
    fetchSharedByMe,
    fetchSharedWithMe,
    fetchTrash,
} from '@plaatfm/core/commands/remote/resource';
import {handleFirstConnect, handleReconnect} from '@plaatfm/core/commands/websocket';
import TestHelper from '@test/test_helper';

const serverUrl = 'https://example.com';

jest.mock('@plaatfm/core/commands/remote/entry', () => ({fetchAppEntryData: jest.fn(async () => ({}))}));
jest.mock('@plaatfm/core/commands/remote/resource', () => ({
    fetchFavorites: jest.fn(async () => ({})),
    fetchResourcesByPath: jest.fn(async () => ({})),
    fetchSharedByMe: jest.fn(async () => ({})),
    fetchSharedWithMe: jest.fn(async () => ({})),
    fetchTrash: jest.fn(async () => ({})),
}));

beforeEach(async () => {
    jest.clearAllMocks();
    await DatabaseManager.init([serverUrl]);
    const {operator} = DatabaseManager.serverDatabases[serverUrl]!;
    (fetchAppEntryData as jest.Mock).mockResolvedValue({});

    await operator.handleDrives({
        drives: [
            TestHelper.fakeDrive({id: 'drive1', driveType: 'personal'}),
            TestHelper.fakeDrive({id: 'drive2', driveType: 'project'}),
        ],
        prepareRecordsOnly: false,
    });
    await operator.handleResources({
        resources: [
            TestHelper.fakeResource({id: 'r1', parentReference: {driveId: 'drive1', path: '/'}}),
            TestHelper.fakeResource({id: 'r2', parentReference: {driveId: 'drive1', path: '/sub'}}),
            TestHelper.fakeResource({id: 'r3', parentReference: {driveId: 'drive1', path: '/sub'}}),
            TestHelper.fakeResource({id: 'r4', parentReference: {driveId: 'drive2', path: '/'}}),
            TestHelper.fakeResource({id: 'r5', parentReference: {driveId: 'drive2', path: '/sub'}}),
        ],
        prepareRecordsOnly: false,
    });
});

afterEach(async () => {
    await DatabaseManager.destroyServerDatabase(serverUrl);
});

describe('websocket reconnect resync (spec 22.5)', () => {
    it('handleReconnect pulls entry data and refetches every cached folder, the personal drive trash, favorites and share list', async () => {
        const result = await handleReconnect(serverUrl);

        expect(result).toBeUndefined();
        expect(fetchAppEntryData).toHaveBeenCalledWith(serverUrl);
        // Distinct cached parent paths per drive, fetched once each.
        expect(fetchResourcesByPath).toHaveBeenCalledTimes(2 * 2);
        expect(fetchResourcesByPath).toHaveBeenCalledWith(serverUrl, 'drive1', '/');
        expect(fetchResourcesByPath).toHaveBeenCalledWith(serverUrl, 'drive1', '/sub');
        expect(fetchResourcesByPath).toHaveBeenCalledWith(serverUrl, 'drive2', '/sub');
        // One trash directory per user: fetched once, for the personal
        // drive only — never per-drive (share/mountpoint drives have none).
        expect(fetchTrash).toHaveBeenCalledTimes(1);
        expect(fetchTrash).toHaveBeenCalledWith(serverUrl, 'drive1');
        expect(fetchFavorites).toHaveBeenCalledWith(serverUrl);
        expect(fetchSharedWithMe).toHaveBeenCalledWith(serverUrl);
        expect(fetchSharedByMe).toHaveBeenCalledWith(serverUrl);
    });

    it('handleFirstConnect runs the same reconnect body', async () => {
        await handleFirstConnect(serverUrl);

        expect(fetchAppEntryData).toHaveBeenCalledWith(serverUrl);
        expect(fetchResourcesByPath).toHaveBeenCalled();
    });

    it('returns the entry error and skips the list resync when the entry pull fails', async () => {
        const error = new Error('entry failed');
        (fetchAppEntryData as jest.Mock).mockResolvedValue({error});

        const result = await handleReconnect(serverUrl);

        expect(result).toBe(error);
        expect(fetchResourcesByPath).not.toHaveBeenCalled();
    });
});
