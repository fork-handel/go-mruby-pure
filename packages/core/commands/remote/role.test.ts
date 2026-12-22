import {SYSTEM_IDENTIFIERS} from '@plaatfm/core/constants/database';
import DatabaseManager from '@plaatfm/core/database/manager';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getSystemValue} from '@plaatfm/core/queries/servers/system';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

import {setUserRoles} from '@plaatfm/core/commands/local/user';
import {rulesFor, setPermissions, setRole} from '@plaatfm/core/store/abilities_store';
import {fetchMyAbilities, fetchRoleDefinitions} from '@plaatfm/core/commands/remote/role';

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import type {Database} from '@nozbe/watermelondb';

jest.mock('@plaatfm/core/utils/log');
jest.mock('@plaatfm/core/utils/errors');
jest.mock('@plaatfm/core/commands/local/user', () => ({__esModule: true, setUserRoles: jest.fn(async () => {})}));
jest.mock('@plaatfm/core/store/abilities_store', () => ({
    __esModule: true,
    rulesFor: jest.fn(() => ['read-all']),
    setPermissions: jest.fn(),
    setRole: jest.fn(),
}));

const serverUrl = 'baseHandler.test.com';
let database: Database;
let operator: ServerDataOperator;

const roleDefinitions = [{id: 'r1', displayName: 'Viewer'}];
const roles = [{id: 'r1', name: 'viewer', displayName: 'Viewer'}];
const permissions = ['read-all'];

const mockClient = {
    getRoleDefinitions: jest.fn(),
    listRoles: jest.fn(),
    listAssignments: jest.fn(),
    listPermissionNames: jest.fn(),
};

beforeAll(() => {
    // @ts-ignore
    NetworkManager.getClient = () => mockClient;
});

beforeEach(async () => {
    jest.clearAllMocks();
    (rulesFor as jest.Mock).mockReturnValue(['read-all']);
    await DatabaseManager.init([serverUrl]);
    ({database, operator} = DatabaseManager.serverDatabases[serverUrl]!);
});

afterEach(async () => {
    await DatabaseManager.destroyServerDatabase(serverUrl);
});

describe('fetchRoleDefinitions', () => {
    it('should fetch role definitions successfully', async () => {
        mockClient.getRoleDefinitions.mockResolvedValue(roleDefinitions);

        const result = await fetchRoleDefinitions(serverUrl);

        expect(mockClient.getRoleDefinitions).toHaveBeenCalledWith();
        expect(result).toEqual({roleDefinitions});
        expect(await getSystemValue(database, SYSTEM_IDENTIFIERS.ROLE_DEFINITIONS)).toEqual(roleDefinitions);
    });

    it('should handle error during fetchRoleDefinitions', async () => {
        const error = new Error('Test error');
        mockClient.getRoleDefinitions.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchRoleDefinitions(serverUrl);

        expect(mockClient.getRoleDefinitions).toHaveBeenCalledWith();
        expect(logDebug).toHaveBeenCalledWith('error on fetchRoleDefinitions', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('fetchMyAbilities', () => {
    it('should fetch my abilities successfully', async () => {
        const handleRole = jest.spyOn(operator, 'handleRole');
        mockClient.listRoles.mockResolvedValue(roles);
        mockClient.listAssignments.mockResolvedValue([{roleId: 'r1'}]);
        mockClient.listPermissionNames.mockResolvedValue(permissions);

        const result = await fetchMyAbilities(serverUrl, 'u1');

        expect(mockClient.listRoles).toHaveBeenCalledWith();
        expect(mockClient.listAssignments).toHaveBeenCalledWith('u1');
        expect(mockClient.listPermissionNames).toHaveBeenCalledWith('u1');
        expect(setRole).toHaveBeenCalledWith(serverUrl, roles[0]);
        expect(setPermissions).toHaveBeenCalledWith(serverUrl, permissions);
        expect(handleRole).toHaveBeenCalledWith({
            prepareRecordsOnly: false,
            roles: [{name: 'viewer', permissions: ['read-all']}],
        });
        expect(setUserRoles).toHaveBeenCalledWith(serverUrl, 'u1', ['viewer']);
        expect(result).toEqual({roles, permissions, role: 'r1'});
    });

    it('should handle no assignment in fetchMyAbilities', async () => {
        mockClient.listRoles.mockResolvedValue(roles);
        mockClient.listAssignments.mockResolvedValue([]);
        mockClient.listPermissionNames.mockResolvedValue(permissions);

        const result = await fetchMyAbilities(serverUrl, 'u1');

        expect(setRole).toHaveBeenCalledWith(serverUrl, null);
        expect(setUserRoles).toHaveBeenCalledWith(serverUrl, 'u1', []);
        expect(result).toEqual({roles, permissions, role: null});
    });

    it('should handle error during fetchMyAbilities', async () => {
        const error = new Error('Test error');
        mockClient.listRoles.mockRejectedValue(error);
        mockClient.listAssignments.mockResolvedValue([]);
        mockClient.listPermissionNames.mockResolvedValue([]);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchMyAbilities(serverUrl, 'u1');

        expect(mockClient.listRoles).toHaveBeenCalledWith();
        expect(logDebug).toHaveBeenCalledWith('error on fetchMyAbilities', 'Full error message');
        expect(result).toEqual({error});
    });
});
