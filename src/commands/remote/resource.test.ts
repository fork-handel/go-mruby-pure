import {MM_TABLES} from '@/constants/database';
import DatabaseManager from '@/database/manager';
import NetworkManager from '@/managers/network_manager';
import {getResourceById} from '@/queries/servers/resource';
import {getFullErrorMessage} from '@/utils/errors';
import {logDebug} from '@/utils/log';

import {
    copyResource,
    createFolder,
    createFolderPath,
    deleteResource,
    emptyTrash,
    fetchDriveItem,
    fetchFavorites,
    fetchResourcesByPath,
    fetchSharedByMe,
    fetchSharedWithMe,
    fetchTrash,
    followDriveItem,
    moveResource,
    restoreResource,
    unfollowDriveItem,
} from '@/commands/remote/resource';

import type ServerDataOperator from '@/database/operator/server_data_operator';
import type {Database} from '@nozbe/watermelondb';

jest.mock('@/utils/log');
jest.mock('@/utils/errors');

const serverUrl = 'baseHandler.test.com';
let database: Database;
let operator: ServerDataOperator;

const resourceIds = async () => (await database.get(MM_TABLES.SERVER.RESOURCE).query().fetch()).map((r) => r.id).sort();

const mockClient = {
    getDriveItem: jest.fn(),
    list: jest.fn(),
    listTrash: jest.fn(),
    getSharedWithMe: jest.fn(),
    getSharedByMe: jest.fn(),
    getFavorites: jest.fn(),
    mkcol: jest.fn(),
    remove: jest.fn(),
    move: jest.fn(),
    copy: jest.fn(),
    restore: jest.fn(),
    emptyTrash: jest.fn(),
    followDriveItem: jest.fn(),
    unfollowDriveItem: jest.fn(),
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
describe('fetchDriveItem', () => {
    it('should fetchDriveItem successfully', async () => {
        mockClient.getDriveItem.mockResolvedValue({id: 'i1', name: 'file.txt', path: '/file.txt', drive_id: 'd1'});

        const result = await fetchDriveItem(serverUrl, 'd1', 'i1');

        expect(mockClient.getDriveItem).toHaveBeenCalledWith('d1', 'i1');
        expect(result).toEqual({item: {id: 'i1', name: 'file.txt', path: '/file.txt', drive_id: 'd1'}});
        expect(await resourceIds()).toEqual(['i1']);
    });

    it('should handle error during fetchDriveItem', async () => {
        const error = new Error('Test error');
        mockClient.getDriveItem.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchDriveItem(serverUrl, 'd1', 'i1');

        expect(mockClient.getDriveItem).toHaveBeenCalledWith('d1', 'i1');
        expect(logDebug).toHaveBeenCalledWith('error on fetchDriveItem', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('fetchResourcesByPath', () => {
    it('should fetchResourcesByPath successfully', async () => {
        mockClient.list.mockResolvedValue({
            self: {id: 'd1', name: 'Space', path: '/', drive_id: 'd1'},
            children: [{id: 'f1', name: 'file.txt', path: '/file.txt', drive_id: 'd1'}],
        });

        const result = await fetchResourcesByPath(serverUrl, 'd1', '/');

        expect(mockClient.list).toHaveBeenCalledWith('d1', '/');
        expect(result.children).toHaveLength(1);
        expect(await resourceIds()).toEqual(['d1', 'f1']);
    });

    it('should drop rows the server no longer lists', async () => {
        await operator.handleResources({
            resources: [{id: 'gone', name: 'gone.txt', path: '/gone.txt', drive_id: 'd1'}],
            prepareRecordsOnly: false,
        });
        mockClient.list.mockResolvedValue({
            self: {id: 'd1', name: 'Space', path: '/', drive_id: 'd1'},
            children: [{id: 'f1', name: 'file.txt', path: '/file.txt', drive_id: 'd1'}],
        });

        const result = await fetchResourcesByPath(serverUrl, 'd1', '/');

        expect(mockClient.list).toHaveBeenCalledWith('d1', '/');
        expect(result.error).toBeUndefined();
        expect(await resourceIds()).toEqual(['d1', 'f1']);
    });

    it('should handle error during fetchResourcesByPath', async () => {
        const error = new Error('Test error');
        mockClient.list.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchResourcesByPath(serverUrl, 'd1', '/');

        expect(mockClient.list).toHaveBeenCalledWith('d1', '/');
        expect(logDebug).toHaveBeenCalledWith('error on fetchResourcesByPath', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('fetchTrash', () => {
    it('should fetchTrash successfully', async () => {
        mockClient.listTrash.mockResolvedValue([{id: 'i1', name: 'file.txt', path: '/file.txt', drive_id: 'd1'}]);

        const result = await fetchTrash(serverUrl, 'd1');

        expect(mockClient.listTrash).toHaveBeenCalledWith('d1');
        expect(result).toEqual({items: [{id: 'i1', name: 'file.txt', path: '/file.txt', drive_id: 'd1'}]});
        expect(await resourceIds()).toEqual(['i1']);
    });

    it('should handle error during fetchTrash', async () => {
        const error = new Error('Test error');
        mockClient.listTrash.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchTrash(serverUrl, 'd1');

        expect(mockClient.listTrash).toHaveBeenCalledWith('d1');
        expect(logDebug).toHaveBeenCalledWith('error on fetchTrash', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('fetchSharedWithMe', () => {
    it('should fetchSharedWithMe successfully', async () => {
        mockClient.getSharedWithMe.mockResolvedValue([{id: 'i1', name: 'file.txt', path: '/file.txt', drive_id: 'd1'}]);

        const result = await fetchSharedWithMe(serverUrl);

        expect(mockClient.getSharedWithMe).toHaveBeenCalledWith();
        expect(result).toEqual({items: [{id: 'i1', name: 'file.txt', path: '/file.txt', drive_id: 'd1'}]});
        expect(await resourceIds()).toEqual(['i1']);
    });

    it('should handle error during fetchSharedWithMe', async () => {
        const error = new Error('Test error');
        mockClient.getSharedWithMe.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchSharedWithMe(serverUrl);

        expect(mockClient.getSharedWithMe).toHaveBeenCalledWith();
        expect(logDebug).toHaveBeenCalledWith('error on fetchSharedWithMe', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('fetchSharedByMe', () => {
    it('should fetchSharedByMe successfully', async () => {
        mockClient.getSharedByMe.mockResolvedValue([{id: 'i1', name: 'file.txt', path: '/file.txt', drive_id: 'd1'}]);

        const result = await fetchSharedByMe(serverUrl);

        expect(mockClient.getSharedByMe).toHaveBeenCalledWith();
        expect(result).toEqual({items: [{id: 'i1', name: 'file.txt', path: '/file.txt', drive_id: 'd1'}]});
        expect(await resourceIds()).toEqual(['i1']);
    });

    it('should handle error during fetchSharedByMe', async () => {
        const error = new Error('Test error');
        mockClient.getSharedByMe.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchSharedByMe(serverUrl);

        expect(mockClient.getSharedByMe).toHaveBeenCalledWith();
        expect(logDebug).toHaveBeenCalledWith('error on fetchSharedByMe', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('fetchFavorites', () => {
    it('should fetchFavorites successfully', async () => {
        mockClient.getFavorites.mockResolvedValue([{id: 'i1', name: 'file.txt', path: '/file.txt', drive_id: 'd1'}]);

        const result = await fetchFavorites(serverUrl);

        expect(mockClient.getFavorites).toHaveBeenCalledWith();
        expect(result).toEqual({items: [{id: 'i1', name: 'file.txt', path: '/file.txt', drive_id: 'd1'}]});
        expect(await resourceIds()).toEqual(['i1']);
    });

    it('should handle error during fetchFavorites', async () => {
        const error = new Error('Test error');
        mockClient.getFavorites.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchFavorites(serverUrl);

        expect(mockClient.getFavorites).toHaveBeenCalledWith();
        expect(logDebug).toHaveBeenCalledWith('error on fetchFavorites', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('createFolderPath', () => {
    it('should createFolderPath successfully', async () => {
        mockClient.mkcol.mockResolvedValue(undefined);

        const result = await createFolderPath(serverUrl, 'd1', '/folder');

        expect(mockClient.mkcol).toHaveBeenCalledWith('d1', '/folder');
        expect(result).toEqual({path: '/folder'});
    });

    it('should handle error during createFolderPath', async () => {
        const error = new Error('Test error');
        mockClient.mkcol.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await createFolderPath(serverUrl, 'd1', '/folder');

        expect(mockClient.mkcol).toHaveBeenCalledWith('d1', '/folder');
        expect(logDebug).toHaveBeenCalledWith('error on createFolderPath', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('createFolder', () => {
    it('should createFolder successfully', async () => {
        mockClient.mkcol.mockResolvedValue(undefined);
        mockClient.list.mockResolvedValue({
            self: {id: 'd1', name: 'Space', path: '/', drive_id: 'd1'},
            children: [{id: 'f1', name: 'file.txt', path: '/file.txt', drive_id: 'd1'}],
        });

        const result = await createFolder(serverUrl, 'd1', '/folder');

        expect(mockClient.mkcol).toHaveBeenCalledWith('d1', '/folder');
        expect(mockClient.list).toHaveBeenCalledWith('d1', '/folder');
        expect(result.children).toHaveLength(1);
    });

    it('should handle error during createFolder', async () => {
        const error = new Error('Test error');
        mockClient.mkcol.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await createFolder(serverUrl, 'd1', '/folder');

        expect(mockClient.mkcol).toHaveBeenCalledWith('d1', '/folder');
        expect(logDebug).toHaveBeenCalledWith('error on createFolderPath', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('deleteResource', () => {
    it('should deleteResource successfully', async () => {
        await operator.handleResources({
            resources: [{id: 'i1', name: 'file.txt', path: '/file.txt', drive_id: 'd1'}],
            prepareRecordsOnly: false,
        });
        mockClient.remove.mockResolvedValue(undefined);

        const result = await deleteResource(serverUrl, 'd1', '/file.txt', 'i1');

        expect(mockClient.remove).toHaveBeenCalledWith('d1', '/file.txt');
        expect(result).toEqual({path: '/file.txt'});
        expect(await getResourceById(database, 'i1')).toBeUndefined();
    });

    it('should handle error during deleteResource', async () => {
        const error = new Error('Test error');
        mockClient.remove.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await deleteResource(serverUrl, 'd1', '/file.txt', 'i1');

        expect(mockClient.remove).toHaveBeenCalledWith('d1', '/file.txt');
        expect(logDebug).toHaveBeenCalledWith('error on deleteResource', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('moveResource', () => {
    it('should moveResource successfully', async () => {
        mockClient.move.mockResolvedValue(undefined);

        const result = await moveResource(serverUrl, 'd1', '/from.txt', '/to.txt');

        expect(mockClient.move).toHaveBeenCalledWith('d1', '/from.txt', '/to.txt', false);
        expect(result).toEqual({from: '/from.txt', to: '/to.txt'});
    });

    it('should handle error during moveResource', async () => {
        const error = new Error('Test error');
        mockClient.move.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await moveResource(serverUrl, 'd1', '/from.txt', '/to.txt');

        expect(mockClient.move).toHaveBeenCalledWith('d1', '/from.txt', '/to.txt', false);
        expect(logDebug).toHaveBeenCalledWith('error on moveResource', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('copyResource', () => {
    it('should copyResource successfully', async () => {
        mockClient.copy.mockResolvedValue(undefined);

        const result = await copyResource(serverUrl, 'd1', '/from.txt', '/to.txt');

        expect(mockClient.copy).toHaveBeenCalledWith('d1', '/from.txt', '/to.txt', false);
        expect(result).toEqual({from: '/from.txt', to: '/to.txt'});
    });

    it('should handle error during copyResource', async () => {
        const error = new Error('Test error');
        mockClient.copy.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await copyResource(serverUrl, 'd1', '/from.txt', '/to.txt');

        expect(mockClient.copy).toHaveBeenCalledWith('d1', '/from.txt', '/to.txt', false);
        expect(logDebug).toHaveBeenCalledWith('error on copyResource', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('restoreResource', () => {
    it('should restoreResource successfully', async () => {
        mockClient.restore.mockResolvedValue(undefined);

        const result = await restoreResource(serverUrl, 'd1', 'i1', '/restored.txt');

        expect(mockClient.restore).toHaveBeenCalledWith('d1', 'i1', '/restored.txt', false);
        expect(result).toEqual({id: 'i1', to: '/restored.txt'});
    });

    it('should handle error during restoreResource', async () => {
        const error = new Error('Test error');
        mockClient.restore.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await restoreResource(serverUrl, 'd1', 'i1', '/restored.txt');

        expect(mockClient.restore).toHaveBeenCalledWith('d1', 'i1', '/restored.txt', false);
        expect(logDebug).toHaveBeenCalledWith('error on restoreResource', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('emptyTrash', () => {
    it('should emptyTrash successfully', async () => {
        mockClient.emptyTrash.mockResolvedValue(undefined);

        const result = await emptyTrash(serverUrl, 'd1');

        expect(mockClient.emptyTrash).toHaveBeenCalledWith('d1');
        expect(result).toEqual({driveId: 'd1'});
    });

    it('should handle error during emptyTrash', async () => {
        const error = new Error('Test error');
        mockClient.emptyTrash.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await emptyTrash(serverUrl, 'd1');

        expect(mockClient.emptyTrash).toHaveBeenCalledWith('d1');
        expect(logDebug).toHaveBeenCalledWith('error on emptyTrash', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('followDriveItem', () => {
    it('should followDriveItem successfully', async () => {
        mockClient.followDriveItem.mockResolvedValue(undefined);

        const result = await followDriveItem(serverUrl, 'i1');

        expect(mockClient.followDriveItem).toHaveBeenCalledWith('i1');
        expect(result).toEqual({itemId: 'i1'});
    });

    it('should handle error during followDriveItem', async () => {
        const error = new Error('Test error');
        mockClient.followDriveItem.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await followDriveItem(serverUrl, 'i1');

        expect(mockClient.followDriveItem).toHaveBeenCalledWith('i1');
        expect(logDebug).toHaveBeenCalledWith('error on followDriveItem', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('unfollowDriveItem', () => {
    it('should unfollowDriveItem successfully', async () => {
        mockClient.unfollowDriveItem.mockResolvedValue(undefined);

        const result = await unfollowDriveItem(serverUrl, 'i1');

        expect(mockClient.unfollowDriveItem).toHaveBeenCalledWith('i1');
        expect(result).toEqual({itemId: 'i1'});
    });

    it('should handle error during unfollowDriveItem', async () => {
        const error = new Error('Test error');
        mockClient.unfollowDriveItem.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await unfollowDriveItem(serverUrl, 'i1');

        expect(mockClient.unfollowDriveItem).toHaveBeenCalledWith('i1');
        expect(logDebug).toHaveBeenCalledWith('error on unfollowDriveItem', 'Full error message');
        expect(result).toEqual({error});
    });
});
