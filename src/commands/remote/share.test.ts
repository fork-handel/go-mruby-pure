import TestHelper from '@test/test_helper';
import DatabaseManager from '@/database/manager';
import NetworkManager from '@/managers/network_manager';
import {getShareById, querySharesForResource} from '@/queries/servers/share';
import {getFullErrorMessage} from '@/utils/errors';
import {logDebug} from '@/utils/log';

import {
    createLink,
    deletePermission,
    fetchPermissions,
    invite,
    setLinkPassword,
    updatePermission,
} from '@/commands/remote/share';

import type ServerDataOperator from '@/database/operator/server_data_operator';
import type {Database} from '@nozbe/watermelondb';

jest.mock('@/utils/log');
jest.mock('@/utils/errors');

const serverUrl = 'baseHandler.test.com';
const perm = TestHelper.fakeShare({id: 'p1', roles: ['viewer']});
let database: Database;
let operator: ServerDataOperator;

const mockClient = {
    listPermissionsAndRoles: jest.fn(),
    invite: jest.fn(),
    updatePermission: jest.fn(),
    deletePermission: jest.fn(),
    createLink: jest.fn(),
    setLinkPassword: jest.fn(),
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

describe('fetchPermissions', () => {
    it('should fetch permissions successfully', async () => {
        mockClient.listPermissionsAndRoles.mockResolvedValue({
            permissions: [perm],
            roles: [{id: 'r1', displayName: 'Viewer'}],
        });

        const result = await fetchPermissions(serverUrl, 'd1', 'i1');

        expect(mockClient.listPermissionsAndRoles).toHaveBeenCalledWith('d1', 'i1');
        expect(result).toEqual({permissions: [perm], roles: [{id: 'r1', displayName: 'Viewer'}]});
        expect((await querySharesForResource(database, 'i1').fetch()).map((share) => share.id)).toEqual(['p1']);
    });

    it('should prune shares the server no longer reports', async () => {
        await operator.handleShares({
            shares: [{id: 'p2', resource_id: 'i1', drive_id: 'd1', roles: ['viewer']}],
            prepareRecordsOnly: false,
        });
        mockClient.listPermissionsAndRoles.mockResolvedValue({permissions: [perm], roles: []});

        const result = await fetchPermissions(serverUrl, 'd1', 'i1');

        expect(mockClient.listPermissionsAndRoles).toHaveBeenCalledWith('d1', 'i1');
        expect(result.error).toBeUndefined();
        expect((await querySharesForResource(database, 'i1').fetch()).map((share) => share.id)).toEqual(['p1']);
    });

    it('should handle error during fetchPermissions', async () => {
        const error = new Error('Test error');
        mockClient.listPermissionsAndRoles.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchPermissions(serverUrl, 'd1', 'i1');

        expect(mockClient.listPermissionsAndRoles).toHaveBeenCalledWith('d1', 'i1');
        expect(logDebug).toHaveBeenCalledWith('error on fetchPermissions', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('invite', () => {
    it('should invite successfully', async () => {
        mockClient.invite.mockResolvedValue([perm]);
        const recipients = [{objectId: 'u1', '@libre.graph.recipient.type': 'user' as const}];

        const result = await invite(serverUrl, 'd1', 'i1', recipients, ['r1']);

        expect(mockClient.invite).toHaveBeenCalledWith('d1', 'i1', recipients, ['r1'], undefined);
        expect(result).toEqual({permissions: [perm]});
        expect((await querySharesForResource(database, 'i1').fetch()).map((share) => share.id)).toEqual(['p1']);
    });

    it('should handle error during invite', async () => {
        const error = new Error('Test error');
        mockClient.invite.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await invite(serverUrl, 'd1', 'i1', [], ['r1']);

        expect(mockClient.invite).toHaveBeenCalledWith('d1', 'i1', [], ['r1'], undefined);
        expect(logDebug).toHaveBeenCalledWith('error on invite', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('updatePermission', () => {
    it('should update a permission successfully', async () => {
        mockClient.updatePermission.mockResolvedValue(perm);

        const result = await updatePermission(serverUrl, 'd1', 'i1', 'p1', {roles: ['editor']});

        expect(mockClient.updatePermission).toHaveBeenCalledWith('d1', 'i1', 'p1', {roles: ['editor']});
        expect(result).toEqual({permission: perm});
        expect((await querySharesForResource(database, 'i1').fetch()).map((share) => share.id)).toEqual(['p1']);
    });

    it('should handle error during updatePermission', async () => {
        const error = new Error('Test error');
        mockClient.updatePermission.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await updatePermission(serverUrl, 'd1', 'i1', 'p1', {roles: ['editor']});

        expect(mockClient.updatePermission).toHaveBeenCalledWith('d1', 'i1', 'p1', {roles: ['editor']});
        expect(logDebug).toHaveBeenCalledWith('error on updatePermission', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('deletePermission', () => {
    it('should delete a permission successfully', async () => {
        await operator.handleShares({
            shares: [{id: 'p1', resource_id: 'i1', drive_id: 'd1', roles: ['viewer']}],
            prepareRecordsOnly: false,
        });
        mockClient.deletePermission.mockResolvedValue(undefined);

        const result = await deletePermission(serverUrl, 'd1', 'i1', 'p1');

        expect(mockClient.deletePermission).toHaveBeenCalledWith('d1', 'i1', 'p1');
        expect(result).toEqual({permissionId: 'p1'});
        expect(await getShareById(database, 'p1')).toBeUndefined();
    });

    it('should handle error during deletePermission', async () => {
        const error = new Error('Test error');
        mockClient.deletePermission.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await deletePermission(serverUrl, 'd1', 'i1', 'p1');

        expect(mockClient.deletePermission).toHaveBeenCalledWith('d1', 'i1', 'p1');
        expect(logDebug).toHaveBeenCalledWith('error on deletePermission', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('createLink', () => {
    it('should create a link successfully', async () => {
        mockClient.createLink.mockResolvedValue(perm);

        const result = await createLink(serverUrl, 'd1', 'i1', {type: 'view'});

        expect(mockClient.createLink).toHaveBeenCalledWith('d1', 'i1', {type: 'view'});
        expect(result).toEqual({permission: perm});
        expect((await querySharesForResource(database, 'i1').fetch()).map((share) => share.id)).toEqual(['p1']);
    });

    it('should handle error during createLink', async () => {
        const error = new Error('Test error');
        mockClient.createLink.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await createLink(serverUrl, 'd1', 'i1', {type: 'view'});

        expect(mockClient.createLink).toHaveBeenCalledWith('d1', 'i1', {type: 'view'});
        expect(logDebug).toHaveBeenCalledWith('error on createLink', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('setLinkPassword', () => {
    it('should set a link password successfully', async () => {
        mockClient.setLinkPassword.mockResolvedValue(perm);

        const result = await setLinkPassword(serverUrl, 'd1', 'i1', 'p1', 'pw');

        expect(mockClient.setLinkPassword).toHaveBeenCalledWith('d1', 'i1', 'p1', 'pw');
        expect(result).toEqual({permission: perm});
        expect((await querySharesForResource(database, 'i1').fetch()).map((share) => share.id)).toEqual(['p1']);
    });

    it('should handle error during setLinkPassword', async () => {
        const error = new Error('Test error');
        mockClient.setLinkPassword.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await setLinkPassword(serverUrl, 'd1', 'i1', 'p1', 'pw');

        expect(mockClient.setLinkPassword).toHaveBeenCalledWith('d1', 'i1', 'p1', 'pw');
        expect(logDebug).toHaveBeenCalledWith('error on setLinkPassword', 'Full error message');
        expect(result).toEqual({error});
    });
});
