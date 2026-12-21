import TestHelper from '@test/test_helper';
import DatabaseManager from '@/database/manager';
import NetworkManager from '@/managers/network_manager';
import {getDriveById, queryAllDrives} from '@/queries/servers/drive';
import {getFullErrorMessage} from '@/utils/errors';
import {logDebug} from '@/utils/log';

import {
    createDrive,
    deleteDrive,
    disableDrive,
    fetchAllDrives,
    fetchDriveById,
    fetchDrives,
    restoreDrive,
    updateDrive,
} from '@/commands/remote/drive';

import type ServerDataOperator from '@/database/operator/server_data_operator';
import type {Database} from '@nozbe/watermelondb';

jest.mock('@/utils/log');
jest.mock('@/utils/errors');

const serverUrl = 'baseHandler.test.com';
const drive = TestHelper.fakeDrive({id: 'd1', name: 'Drive', driveType: 'personal'});
let database: Database;
let operator: ServerDataOperator;

const mockClient = {
    getDrives: jest.fn(),
    getAllDrives: jest.fn(),
    getDrive: jest.fn(),
    createDrive: jest.fn(),
    updateDrive: jest.fn(),
    disableDrive: jest.fn(),
    deleteDrive: jest.fn(),
    restoreDrive: jest.fn(),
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

describe('fetchDrives', () => {
    it('should fetch drives successfully', async () => {
        mockClient.getDrives.mockResolvedValue([drive]);

        const result = await fetchDrives(serverUrl);

        expect(mockClient.getDrives).toHaveBeenCalledWith();
        expect(result).toEqual({drives: [drive]});
        expect((await queryAllDrives(database).fetch()).map((d) => d.id)).toEqual(['d1']);
    });

    it('should prune drives the server no longer reports', async () => {
        await operator.handleDrives({drives: [{id: 'd-stale', name: 'Stale'}], prepareRecordsOnly: false});
        mockClient.getDrives.mockResolvedValue([drive]);

        const result = await fetchDrives(serverUrl);

        expect(mockClient.getDrives).toHaveBeenCalledWith();
        expect(result.error).toBeUndefined();
        expect((await queryAllDrives(database).fetch()).map((d) => d.id)).toEqual(['d1']);
    });

    it('should handle error during fetchDrives', async () => {
        const error = new Error('Test error');
        mockClient.getDrives.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchDrives(serverUrl);

        expect(mockClient.getDrives).toHaveBeenCalledWith();
        expect(logDebug).toHaveBeenCalledWith('error on fetchDrives', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('fetchAllDrives', () => {
    it('should fetch all drives successfully', async () => {
        mockClient.getAllDrives.mockResolvedValue([drive]);

        const result = await fetchAllDrives(serverUrl);

        expect(mockClient.getAllDrives).toHaveBeenCalledWith();
        expect(result).toEqual({drives: [drive]});
        expect((await queryAllDrives(database).fetch()).map((d) => d.id)).toEqual(['d1']);
    });

    it('should handle error during fetchAllDrives', async () => {
        const error = new Error('Test error');
        mockClient.getAllDrives.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchAllDrives(serverUrl);

        expect(mockClient.getAllDrives).toHaveBeenCalledWith();
        expect(logDebug).toHaveBeenCalledWith('error on fetchAllDrives', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('fetchDriveById', () => {
    it('should fetch a drive successfully', async () => {
        mockClient.getDrive.mockResolvedValue(drive);

        const result = await fetchDriveById(serverUrl, 'd1');

        expect(mockClient.getDrive).toHaveBeenCalledWith('d1');
        expect(result).toEqual({drive});
        expect((await queryAllDrives(database).fetch()).map((d) => d.id)).toEqual(['d1']);
    });

    it('should handle error during fetchDriveById', async () => {
        const error = new Error('Test error');
        mockClient.getDrive.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchDriveById(serverUrl, 'd1');

        expect(mockClient.getDrive).toHaveBeenCalledWith('d1');
        expect(logDebug).toHaveBeenCalledWith('error on fetchDriveById', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('createDrive', () => {
    it('should create a drive successfully', async () => {
        mockClient.createDrive.mockResolvedValue(drive);

        const result = await createDrive(serverUrl, {name: 'Drive'});

        expect(mockClient.createDrive).toHaveBeenCalledWith({name: 'Drive'});
        expect(result).toEqual({drive});
        expect((await queryAllDrives(database).fetch()).map((d) => d.id)).toEqual(['d1']);
    });

    it('should handle error during createDrive', async () => {
        const error = new Error('Test error');
        mockClient.createDrive.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await createDrive(serverUrl, {name: 'Drive'});

        expect(mockClient.createDrive).toHaveBeenCalledWith({name: 'Drive'});
        expect(logDebug).toHaveBeenCalledWith('error on createDrive', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('updateDrive', () => {
    it('should update a drive successfully', async () => {
        mockClient.updateDrive.mockResolvedValue(drive);

        const result = await updateDrive(serverUrl, 'd1', {name: 'Renamed'});

        expect(mockClient.updateDrive).toHaveBeenCalledWith('d1', {name: 'Renamed'});
        expect(result).toEqual({drive});
    });

    it('should handle error during updateDrive', async () => {
        const error = new Error('Test error');
        mockClient.updateDrive.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await updateDrive(serverUrl, 'd1', {name: 'Renamed'});

        expect(mockClient.updateDrive).toHaveBeenCalledWith('d1', {name: 'Renamed'});
        expect(logDebug).toHaveBeenCalledWith('error on updateDrive', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('disableDrive', () => {
    it('should disable a drive successfully', async () => {
        await operator.handleDrives({drives: [drive], prepareRecordsOnly: false});
        mockClient.disableDrive.mockResolvedValue(undefined);

        await disableDrive(serverUrl, 'd1');

        expect(mockClient.disableDrive).toHaveBeenCalledWith('d1');
        expect((await getDriveById(database, 'd1'))?.rootDeletedState).toBe('trashed');
    });

    it('should handle error during disableDrive', async () => {
        const error = new Error('Test error');
        mockClient.disableDrive.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await disableDrive(serverUrl, 'd1');

        expect(mockClient.disableDrive).toHaveBeenCalledWith('d1');
        expect(logDebug).toHaveBeenCalledWith('error on disableDrive', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('deleteDrive', () => {
    it('should delete a drive successfully', async () => {
        await operator.handleDrives({drives: [drive], prepareRecordsOnly: false});
        mockClient.deleteDrive.mockResolvedValue(undefined);

        await deleteDrive(serverUrl, 'd1');

        expect(mockClient.deleteDrive).toHaveBeenCalledWith('d1');
        expect(await getDriveById(database, 'd1')).toBeUndefined();
    });

    it('should handle error during deleteDrive', async () => {
        const error = new Error('Test error');
        mockClient.deleteDrive.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await deleteDrive(serverUrl, 'd1');

        expect(mockClient.deleteDrive).toHaveBeenCalledWith('d1');
        expect(logDebug).toHaveBeenCalledWith('error on deleteDrive', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('restoreDrive', () => {
    it('should restore a drive successfully', async () => {
        mockClient.restoreDrive.mockResolvedValue(drive);

        const result = await restoreDrive(serverUrl, 'd1', 'Drive');

        expect(mockClient.restoreDrive).toHaveBeenCalledWith('d1', 'Drive');
        expect(result).toEqual({drive});
        expect((await queryAllDrives(database).fetch()).map((d) => d.id)).toEqual(['d1']);
    });

    it('should handle error during restoreDrive', async () => {
        const error = new Error('Test error');
        mockClient.restoreDrive.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await restoreDrive(serverUrl, 'd1', 'Drive');

        expect(mockClient.restoreDrive).toHaveBeenCalledWith('d1', 'Drive');
        expect(logDebug).toHaveBeenCalledWith('error on restoreDrive', 'Full error message');
        expect(result).toEqual({error});
    });
});
