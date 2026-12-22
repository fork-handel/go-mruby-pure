import TestHelper from '@test/test_helper';
import DatabaseManager from '@plaatfm/core/database/manager';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {queryAllGroups} from '@plaatfm/core/queries/servers/group';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

import SecurityManager from '@plaatfm/core/managers/security_manager';
import {fetchMyAbilities, fetchRoleDefinitions} from '@plaatfm/core/commands/remote/role';
import {loadWebConfig} from '@plaatfm/core/utils/web_config_store';
import {fetchAppEntryData, loginEntry} from '@plaatfm/core/commands/remote/entry';

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import type {Database} from '@nozbe/watermelondb';

jest.mock('@plaatfm/core/utils/log');
jest.mock('@plaatfm/core/utils/errors');
jest.mock('@plaatfm/core/utils/web_config_store', () => ({loadWebConfig: jest.fn(async () => {})}));
jest.mock('@plaatfm/core/commands/remote/role', () => ({
    fetchMyAbilities: jest.fn(async () => ({})),
    fetchRoleDefinitions: jest.fn(async () => ({})),
}));
jest.mock('@plaatfm/core/utils/credentials', () => ({
    getServerCredentials: jest.fn(async () => ({token: 'token'})),
}));
jest.mock('@plaatfm/core/managers/security_manager', () => ({
    __esModule: true,
    default: {addServer: jest.fn()},
}));

const serverUrl = 'baseHandler.test.com';
let database: Database;
let operator: ServerDataOperator;

const mockClient = {
    getMe: jest.fn(),
    getDrives: jest.fn(),
    listGroups: jest.fn(),
    getApplications: jest.fn(),
    getTags: jest.fn(),
    getCapabilities: jest.fn(),
};

beforeAll(() => {
    // @ts-ignore
    NetworkManager.getClient = () => mockClient;
});

beforeEach(async () => {
    jest.clearAllMocks();
    mockClient.getMe.mockResolvedValue(TestHelper.fakeUser({id: 'u1'}));
    mockClient.getDrives.mockResolvedValue([TestHelper.fakeDrive({id: 'd1'})]);
    mockClient.listGroups.mockResolvedValue([TestHelper.fakeGroup({id: 'g1'})]);
    mockClient.getApplications.mockResolvedValue([TestHelper.fakeApplication({id: 'a1'})]);
    mockClient.getTags.mockResolvedValue(['t1']);
    mockClient.getCapabilities.mockResolvedValue({
        capabilities: {files: {favorites: true}},
        version: {string: '1.0.0'},
    });
    (loadWebConfig as jest.Mock).mockResolvedValue(undefined);
    (fetchMyAbilities as jest.Mock).mockResolvedValue({});
    (fetchRoleDefinitions as jest.Mock).mockResolvedValue({});
    await DatabaseManager.init([serverUrl]);
    ({database, operator} = DatabaseManager.serverDatabases[serverUrl]!);
});

afterEach(async () => {
    await DatabaseManager.destroyServerDatabase(serverUrl);
});

describe('fetchAppEntryData', () => {
    it('should fetch entry data successfully', async () => {
        const result = await fetchAppEntryData(serverUrl);

        expect(mockClient.getMe).toHaveBeenCalledWith();
        expect(mockClient.getDrives).toHaveBeenCalledWith();
        expect(mockClient.getCapabilities).toHaveBeenCalledWith();
        expect(loadWebConfig).toHaveBeenCalledWith(serverUrl);
        expect(fetchMyAbilities).toHaveBeenCalledWith(serverUrl, 'u1');
        expect(result.error).toBeUndefined();
        expect((await queryAllGroups(database).fetch()).map((group) => group.id)).toEqual(['g1']);
    });

    it('should delete stale groups the server no longer reports', async () => {
        await operator.handleGroups({groups: [{id: 'g-stale', displayName: 'Stale'}], prepareRecordsOnly: false});

        const result = await fetchAppEntryData(serverUrl);

        expect(mockClient.listGroups).toHaveBeenCalledWith(undefined);
        expect(result.error).toBeUndefined();
        expect((await queryAllGroups(database).fetch()).map((group) => group.id)).toEqual(['g1']);
    });

    it('should handle error during fetchAppEntryData', async () => {
        const error = new Error('Test error');
        (loadWebConfig as jest.Mock).mockRejectedValueOnce(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchAppEntryData(serverUrl);

        expect(mockClient.getMe).toHaveBeenCalledWith();
        expect(logDebug).toHaveBeenCalledWith('error on fetchAppEntryData', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('loginEntry', () => {
    it('should load entry data and role definitions successfully', async () => {
        const result = await loginEntry({serverUrl});

        expect(mockClient.getMe).toHaveBeenCalledWith();
        expect(fetchRoleDefinitions).toHaveBeenCalledWith(serverUrl);
        expect(result).toEqual({});
        expect(SecurityManager.addServer).toHaveBeenCalledWith(serverUrl, {}, false);
    });

    it('should return the error when fetchRoleDefinitions fails', async () => {
        const error = new Error('roles unavailable');
        (fetchRoleDefinitions as jest.Mock).mockResolvedValue({error});

        const result = await loginEntry({serverUrl});

        expect(mockClient.getMe).toHaveBeenCalledWith();
        expect(fetchRoleDefinitions).toHaveBeenCalledWith(serverUrl);
        expect(result).toEqual({error});
    });

    it('should handle error during loginEntry when the entry fetch rejects', async () => {
        const error = new Error('Test error');
        (loadWebConfig as jest.Mock).mockRejectedValueOnce(error);

        const result = await loginEntry({serverUrl});

        expect(mockClient.getMe).toHaveBeenCalledWith();
        expect(result).toEqual({error});
    });
});
