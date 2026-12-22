import TestHelper from '@test/test_helper';
import DatabaseManager from '@plaatfm/core/database/manager';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

import {getCurrentUserId} from '@plaatfm/core/queries/servers/system';
import {getUserById, queryAllUsers, queryUsersById} from '@plaatfm/core/queries/servers/user';

import {
    addUserToGroup,
    assignUserRole,
    changeOwnPassword,
    createUser,
    deleteUser,
    exportPersonalData,
    fetchMe,
    fetchUserById,
    fetchUserByUsername,
    fetchUsers,
    removeUserFromGroup,
    searchUsers,
    updateMe,
    updateUser,
} from '@plaatfm/core/commands/remote/user';

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import type {Database} from '@nozbe/watermelondb';

jest.mock('@plaatfm/core/utils/log');
jest.mock('@plaatfm/core/utils/errors');

const serverUrl = 'baseHandler.test.com';
const user = TestHelper.fakeUser({
    id: 'u1',
    onPremisesSamAccountName: 'alice',
    displayName: 'Alice',
    mail: 'alice@example.com',
});
let database: Database;
let operator: ServerDataOperator;

const mockClient = {
    getMe: jest.fn(),
    listUsers: jest.fn(),
    getUser: jest.fn(),
    createUser: jest.fn(),
    updateUser: jest.fn(),
    deleteUser: jest.fn(),
    addGroupMember: jest.fn(),
    removeGroupMember: jest.fn(),
    updateMe: jest.fn(),
    changeOwnPassword: jest.fn(),
    exportPersonalData: jest.fn(),
    createUserAppRoleAssignment: jest.fn(),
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
describe('fetchMe', () => {
    it('should fetchMe successfully', async () => {
        mockClient.getMe.mockResolvedValue(user);

        const result = await fetchMe(serverUrl);

        expect(mockClient.getMe).toHaveBeenCalledWith();
        expect(result).toEqual({user});
        expect((await queryUsersById(database, ['u1']).fetch()).map((u) => u.id)).toEqual(['u1']);
        expect(await getCurrentUserId(database)).toBe('u1');
    });

    it('should handle error during fetchMe', async () => {
        const error = new Error('Test error');
        mockClient.getMe.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchMe(serverUrl);

        expect(mockClient.getMe).toHaveBeenCalledWith();
        expect(logDebug).toHaveBeenCalledWith('error on fetchMe', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('fetchUsers', () => {
    it('should fetchUsers successfully', async () => {
        mockClient.listUsers.mockResolvedValue([user]);

        const result = await fetchUsers(serverUrl);

        expect(mockClient.listUsers).toHaveBeenCalledWith(undefined);
        expect(result).toEqual({users: [user]});
        expect((await queryAllUsers(database).fetch()).map((u) => u.id)).toEqual(['u1']);
    });

    it('should prune users the server no longer reports', async () => {
        await operator.handleUsers({
            users: [{id: 'u-stale', username: 'stale', onPremisesSamAccountName: 'stale'}],
            prepareRecordsOnly: false,
        });
        mockClient.listUsers.mockResolvedValue([user]);

        const result = await fetchUsers(serverUrl);

        expect(mockClient.listUsers).toHaveBeenCalledWith(undefined);
        expect(result.error).toBeUndefined();
        expect((await queryAllUsers(database).fetch()).map((u) => u.id)).toEqual(['u1']);
    });

    it('should handle error during fetchUsers', async () => {
        const error = new Error('Test error');
        mockClient.listUsers.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchUsers(serverUrl);

        expect(mockClient.listUsers).toHaveBeenCalledWith(undefined);
        expect(logDebug).toHaveBeenCalledWith('error on fetchUsers', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('fetchUserById', () => {
    it('should fetchUserById successfully', async () => {
        mockClient.getUser.mockResolvedValue(user);

        const result = await fetchUserById(serverUrl, 'u1');

        expect(mockClient.getUser).toHaveBeenCalledWith('u1');
        expect(result).toEqual({user});
    });

    it('should handle error during fetchUserById', async () => {
        const error = new Error('Test error');
        mockClient.getUser.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchUserById(serverUrl, 'u1');

        expect(mockClient.getUser).toHaveBeenCalledWith('u1');
        expect(logDebug).toHaveBeenCalledWith('error on fetchUserById', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('fetchUserByUsername', () => {
    it('should fetchUserByUsername successfully without storing', async () => {
        mockClient.getUser.mockResolvedValue(user);

        const result = await fetchUserByUsername(serverUrl, 'alice');

        expect(mockClient.getUser).toHaveBeenCalledWith('alice');
        expect(result).toEqual({user});
        expect(await queryAllUsers(database).fetch()).toHaveLength(0);
    });

    it('should handle error during fetchUserByUsername', async () => {
        const error = new Error('Test error');
        mockClient.getUser.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchUserByUsername(serverUrl, 'alice');

        expect(logDebug).toHaveBeenCalledWith('error on fetchUserById', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('searchUsers', () => {
    it('should searchUsers successfully without storing', async () => {
        mockClient.listUsers.mockResolvedValue([user]);

        const result = await searchUsers(serverUrl, 'ali');

        expect(mockClient.listUsers).toHaveBeenCalledWith('ali');
        expect(result).toEqual({users: [user]});
        expect(await queryAllUsers(database).fetch()).toHaveLength(0);
    });

    it('should handle error during searchUsers', async () => {
        const error = new Error('Test error');
        mockClient.listUsers.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await searchUsers(serverUrl, 'ali');

        expect(logDebug).toHaveBeenCalledWith('error on fetchUsers', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('createUser', () => {
    it('should createUser successfully', async () => {
        mockClient.createUser.mockResolvedValue(user);

        const result = await createUser(serverUrl, {
            onPremisesSamAccountName: 'alice',
            displayName: 'Alice',
            mail: 'alice@example.com',
            passwordProfile: {password: 'secret'},
        });

        expect(mockClient.createUser).toHaveBeenCalledWith({
            onPremisesSamAccountName: 'alice',
            displayName: 'Alice',
            mail: 'alice@example.com',
            passwordProfile: {password: 'secret'},
        });
        expect(result).toEqual({user});
    });

    it('should handle error during createUser', async () => {
        const error = new Error('Test error');
        mockClient.createUser.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await createUser(serverUrl, {
            onPremisesSamAccountName: 'alice',
            displayName: 'Alice',
            mail: 'alice@example.com',
            passwordProfile: {password: 'secret'},
        });

        expect(mockClient.createUser).toHaveBeenCalledWith({
            onPremisesSamAccountName: 'alice',
            displayName: 'Alice',
            mail: 'alice@example.com',
            passwordProfile: {password: 'secret'},
        });
        expect(logDebug).toHaveBeenCalledWith('error on createUser', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('updateUser', () => {
    it('should updateUser successfully', async () => {
        mockClient.updateUser.mockResolvedValue({...user, displayName: 'Alicia'});

        const result = await updateUser(serverUrl, 'u1', {displayName: 'Alicia'});

        expect(mockClient.updateUser).toHaveBeenCalledWith('u1', {displayName: 'Alicia'});
        expect(result.user?.displayName).toBe('Alicia');
    });

    it('should handle error during updateUser', async () => {
        const error = new Error('Test error');
        mockClient.updateUser.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await updateUser(serverUrl, 'u1', {displayName: 'Alicia'});

        expect(mockClient.updateUser).toHaveBeenCalledWith('u1', {displayName: 'Alicia'});
        expect(logDebug).toHaveBeenCalledWith('error on updateUser', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('deleteUser', () => {
    it('should deleteUser successfully', async () => {
        await operator.handleUsers({users: [user], prepareRecordsOnly: false});
        mockClient.deleteUser.mockResolvedValue(undefined);

        const result = await deleteUser(serverUrl, 'u1');

        expect(mockClient.deleteUser).toHaveBeenCalledWith('u1');
        expect(result.user?.id).toBe('u1');
        expect(await getUserById(database, 'u1')).toBeUndefined();
    });

    it('should handle error during deleteUser', async () => {
        const error = new Error('Test error');
        mockClient.deleteUser.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await deleteUser(serverUrl, 'u1');

        expect(mockClient.deleteUser).toHaveBeenCalledWith('u1');
        expect(logDebug).toHaveBeenCalledWith('error on deleteUser', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('addUserToGroup', () => {
    it('should addUserToGroup successfully', async () => {
        mockClient.addGroupMember.mockResolvedValue(undefined);

        const result = await addUserToGroup(serverUrl, 'g1', 'u1');

        expect(mockClient.addGroupMember).toHaveBeenCalledWith('g1', 'u1');
        expect(result).toEqual({member: {group_id: 'g1', user_id: 'u1'}});
    });

    it('should handle error during addUserToGroup', async () => {
        const error = new Error('Test error');
        mockClient.addGroupMember.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await addUserToGroup(serverUrl, 'g1', 'u1');

        expect(mockClient.addGroupMember).toHaveBeenCalledWith('g1', 'u1');
        expect(logDebug).toHaveBeenCalledWith('error on addUserToGroup', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('removeUserFromGroup', () => {
    it('should removeUserFromGroup successfully', async () => {
        await operator.handleGroupMemberships({
            groupMemberships: [{id: 'g1-u1', group_id: 'g1', user_id: 'u1'}],
            prepareRecordsOnly: false,
        });
        mockClient.removeGroupMember.mockResolvedValue(undefined);

        const result = await removeUserFromGroup(serverUrl, 'g1', 'u1');

        expect(mockClient.removeGroupMember).toHaveBeenCalledWith('g1', 'u1');
        expect(result).toEqual({membership: {id: 'g1-u1'}});
    });

    it('should handle error during removeUserFromGroup', async () => {
        const error = new Error('Test error');
        mockClient.removeGroupMember.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await removeUserFromGroup(serverUrl, 'g1', 'u1');

        expect(mockClient.removeGroupMember).toHaveBeenCalledWith('g1', 'u1');
        expect(logDebug).toHaveBeenCalledWith('error on removeUserFromGroup', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('updateMe', () => {
    it('should updateMe successfully', async () => {
        mockClient.updateMe.mockResolvedValue({...user, displayName: 'Alicia'});

        const result = await updateMe(serverUrl, {displayName: 'Alicia'});

        expect(mockClient.updateMe).toHaveBeenCalledWith({displayName: 'Alicia'});
        expect(result.user?.displayName).toBe('Alicia');
    });

    it('should handle error during updateMe', async () => {
        const error = new Error('Test error');
        mockClient.updateMe.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await updateMe(serverUrl, {displayName: 'Alicia'});

        expect(mockClient.updateMe).toHaveBeenCalledWith({displayName: 'Alicia'});
        expect(logDebug).toHaveBeenCalledWith('error on updateMe', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('changeOwnPassword', () => {
    it('should changeOwnPassword successfully', async () => {
        mockClient.changeOwnPassword.mockResolvedValue(undefined);

        const result = await changeOwnPassword(serverUrl, 'old', 'new');

        expect(mockClient.changeOwnPassword).toHaveBeenCalledWith('old', 'new');
        expect(result).toEqual({});
    });

    it('should handle error during changeOwnPassword', async () => {
        const error = new Error('Test error');
        mockClient.changeOwnPassword.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await changeOwnPassword(serverUrl, 'old', 'new');

        expect(mockClient.changeOwnPassword).toHaveBeenCalledWith('old', 'new');
        expect(logDebug).toHaveBeenCalledWith('error on changeOwnPassword', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('exportPersonalData', () => {
    it('should exportPersonalData successfully', async () => {
        mockClient.exportPersonalData.mockResolvedValue(undefined);

        const result = await exportPersonalData(serverUrl, 'u1');

        expect(mockClient.exportPersonalData).toHaveBeenCalledWith('u1');
        expect(result).toEqual({userId: 'u1'});
    });

    it('should handle error during exportPersonalData', async () => {
        const error = new Error('Test error');
        mockClient.exportPersonalData.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await exportPersonalData(serverUrl, 'u1');

        expect(mockClient.exportPersonalData).toHaveBeenCalledWith('u1');
        expect(logDebug).toHaveBeenCalledWith('error on exportPersonalData', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('assignUserRole', () => {
    it('should assignUserRole successfully', async () => {
        mockClient.createUserAppRoleAssignment.mockResolvedValue(undefined);

        const result = await assignUserRole(serverUrl, 'u1', 'r1', 'app1');

        expect(mockClient.createUserAppRoleAssignment).toHaveBeenCalledWith('u1', {
            appRoleId: 'r1',
            resourceId: 'app1',
        });
        expect(result).toEqual({userId: 'u1'});
    });

    it('should handle error during assignUserRole', async () => {
        const error = new Error('Test error');
        mockClient.createUserAppRoleAssignment.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await assignUserRole(serverUrl, 'u1', 'r1', 'app1');

        expect(mockClient.createUserAppRoleAssignment).toHaveBeenCalledWith('u1', {
            appRoleId: 'r1',
            resourceId: 'app1',
        });
        expect(logDebug).toHaveBeenCalledWith('error on assignUserRole', 'Full error message');
        expect(result).toEqual({error});
    });
});
