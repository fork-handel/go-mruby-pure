import TestHelper from '@test/test_helper';
import DatabaseManager from '@plaatfm/core/database/manager';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

import {getGroupById, queryAllGroups, queryGroupMembershipForGroup} from '@plaatfm/core/queries/servers/group';
import {queryAllUsers} from '@plaatfm/core/queries/servers/user';

import {
    addGroupMember,
    createGroup,
    deleteGroup,
    fetchGroupById,
    fetchGroupByName,
    fetchGroupMembers,
    fetchGroups,
    removeGroupMember,
    searchGroups,
    updateGroup,
} from '@plaatfm/core/commands/remote/group';

import type ServerDataOperator from '@plaatfm/core/database/operator/server_data_operator';
import type {Database} from '@nozbe/watermelondb';

jest.mock('@plaatfm/core/utils/log');
jest.mock('@plaatfm/core/utils/errors');

const serverUrl = 'baseHandler.test.com';
const group = TestHelper.fakeGroup({id: 'g1', displayName: 'Eng'});
let database: Database;
let operator: ServerDataOperator;

const mockClient = {
    listGroups: jest.fn(),
    getGroup: jest.fn(),
    createGroup: jest.fn(),
    updateGroup: jest.fn(),
    deleteGroup: jest.fn(),
    listGroupMembers: jest.fn(),
    addGroupMember: jest.fn(),
    removeGroupMember: jest.fn(),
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
describe('fetchGroups', () => {
    it('should fetchGroups successfully', async () => {
        mockClient.listGroups.mockResolvedValue([group]);

        const result = await fetchGroups(serverUrl);

        expect(mockClient.listGroups).toHaveBeenCalledWith(undefined);
        expect(result).toEqual({groups: [group]});
        expect((await queryAllGroups(database).fetch()).map((g) => g.id)).toEqual(['g1']);
    });

    it('should prune groups the server no longer reports', async () => {
        await operator.handleGroups({groups: [{id: 'g-stale', displayName: 'Stale'}], prepareRecordsOnly: false});
        await operator.handleGroupMemberships({
            groupMemberships: [{group_id: 'g-stale', user_id: 'u1'}],
            prepareRecordsOnly: false,
        });
        mockClient.listGroups.mockResolvedValue([group]);

        const result = await fetchGroups(serverUrl);

        expect(mockClient.listGroups).toHaveBeenCalledWith(undefined);
        expect(result.error).toBeUndefined();
        expect((await queryAllGroups(database).fetch()).map((g) => g.id)).toEqual(['g1']);
        expect(await queryGroupMembershipForGroup(database, 'g-stale').fetch()).toHaveLength(0);
    });

    it('should handle error during fetchGroups', async () => {
        const error = new Error('Test error');
        mockClient.listGroups.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchGroups(serverUrl);

        expect(mockClient.listGroups).toHaveBeenCalledWith(undefined);
        expect(logDebug).toHaveBeenCalledWith('error on fetchGroups', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('fetchGroupById', () => {
    it('should fetchGroupById successfully', async () => {
        mockClient.getGroup.mockResolvedValue(group);

        const result = await fetchGroupById(serverUrl, 'g1');

        expect(mockClient.getGroup).toHaveBeenCalledWith('g1');
        expect(result).toEqual({group});
    });

    it('should handle error during fetchGroupById', async () => {
        const error = new Error('Test error');
        mockClient.getGroup.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchGroupById(serverUrl, 'g1');

        expect(mockClient.getGroup).toHaveBeenCalledWith('g1');
        expect(logDebug).toHaveBeenCalledWith('error on fetchGroupById', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('fetchGroupByName', () => {
    it('should fetchGroupByName successfully without storing', async () => {
        mockClient.getGroup.mockResolvedValue(group);

        const result = await fetchGroupByName(serverUrl, 'Eng');

        expect(mockClient.getGroup).toHaveBeenCalledWith('Eng');
        expect(result).toEqual({group});
        expect(await queryAllGroups(database).fetch()).toHaveLength(0);
    });

    it('should handle error during fetchGroupByName', async () => {
        const error = new Error('Test error');
        mockClient.getGroup.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchGroupByName(serverUrl, 'Eng');

        expect(logDebug).toHaveBeenCalledWith('error on fetchGroupById', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('searchGroups', () => {
    it('should searchGroups successfully without storing', async () => {
        mockClient.listGroups.mockResolvedValue([group]);

        const result = await searchGroups(serverUrl, 'en');

        expect(mockClient.listGroups).toHaveBeenCalledWith('en');
        expect(result).toEqual({groups: [group]});
        expect(await queryAllGroups(database).fetch()).toHaveLength(0);
    });

    it('should handle error during searchGroups', async () => {
        const error = new Error('Test error');
        mockClient.listGroups.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await searchGroups(serverUrl, 'en');

        expect(logDebug).toHaveBeenCalledWith('error on fetchGroups', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('createGroup', () => {
    it('should createGroup successfully', async () => {
        mockClient.createGroup.mockResolvedValue(group);

        const result = await createGroup(serverUrl, {displayName: 'Eng'});

        expect(mockClient.createGroup).toHaveBeenCalledWith({displayName: 'Eng'});
        expect(result).toEqual({group});
        expect((await queryAllGroups(database).fetch()).map((g) => g.id)).toEqual(['g1']);
    });

    it('should handle error during createGroup', async () => {
        const error = new Error('Test error');
        mockClient.createGroup.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await createGroup(serverUrl, {displayName: 'Eng'});

        expect(mockClient.createGroup).toHaveBeenCalledWith({displayName: 'Eng'});
        expect(logDebug).toHaveBeenCalledWith('error on createGroup', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('updateGroup', () => {
    it('should updateGroup successfully', async () => {
        mockClient.updateGroup.mockResolvedValue(undefined);
        mockClient.getGroup.mockResolvedValue({...group, displayName: 'Engineering'});

        const result = await updateGroup(serverUrl, 'g1', {displayName: 'Engineering'});

        expect(mockClient.updateGroup).toHaveBeenCalledWith('g1', {displayName: 'Engineering'});
        expect(mockClient.getGroup).toHaveBeenCalledWith('g1');
        expect(result).toEqual({group: {...group, displayName: 'Engineering'}});
    });

    it('should handle error during updateGroup', async () => {
        const error = new Error('Test error');
        mockClient.updateGroup.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await updateGroup(serverUrl, 'g1', {displayName: 'Engineering'});

        expect(mockClient.updateGroup).toHaveBeenCalledWith('g1', {displayName: 'Engineering'});
        expect(logDebug).toHaveBeenCalledWith('error on updateGroup', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('deleteGroup', () => {
    it('should deleteGroup successfully', async () => {
        await operator.handleGroups({groups: [group], prepareRecordsOnly: false});
        mockClient.deleteGroup.mockResolvedValue(undefined);

        const result = await deleteGroup(serverUrl, 'g1');

        expect(mockClient.deleteGroup).toHaveBeenCalledWith('g1');
        expect(result.group?.id).toBe('g1');
        expect(await getGroupById(database, 'g1')).toBeUndefined();
    });

    it('should handle error during deleteGroup', async () => {
        const error = new Error('Test error');
        mockClient.deleteGroup.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await deleteGroup(serverUrl, 'g1');

        expect(mockClient.deleteGroup).toHaveBeenCalledWith('g1');
        expect(logDebug).toHaveBeenCalledWith('error on deleteGroup', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('fetchGroupMembers', () => {
    it('should fetchGroupMembers successfully', async () => {
        mockClient.listGroupMembers.mockResolvedValue([
            {id: 'u1', username: 'alice', onPremisesSamAccountName: 'alice', displayName: 'Alice'},
        ]);

        const result = await fetchGroupMembers(serverUrl, 'g1');

        expect(mockClient.listGroupMembers).toHaveBeenCalledWith('g1');
        expect(result).toEqual({
            members: [{id: 'u1', username: 'alice', onPremisesSamAccountName: 'alice', displayName: 'Alice'}],
        });
        expect((await queryAllUsers(database).fetch()).map((u) => u.id)).toEqual(['u1']);
        expect(await queryGroupMembershipForGroup(database, 'g1').fetch()).toHaveLength(1);
    });

    it('should handle error during fetchGroupMembers', async () => {
        const error = new Error('Test error');
        mockClient.listGroupMembers.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await fetchGroupMembers(serverUrl, 'g1');

        expect(mockClient.listGroupMembers).toHaveBeenCalledWith('g1');
        expect(logDebug).toHaveBeenCalledWith('error on fetchGroupMembers', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('addGroupMember', () => {
    it('should addGroupMember successfully', async () => {
        mockClient.addGroupMember.mockResolvedValue(undefined);

        const result = await addGroupMember(serverUrl, 'g1', 'u1');

        expect(mockClient.addGroupMember).toHaveBeenCalledWith('g1', 'u1');
        expect(result).toEqual({member: {group_id: 'g1', user_id: 'u1'}});
        expect(await queryGroupMembershipForGroup(database, 'g1').fetch()).toHaveLength(1);
    });

    it('should handle error during addGroupMember', async () => {
        const error = new Error('Test error');
        mockClient.addGroupMember.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await addGroupMember(serverUrl, 'g1', 'u1');

        expect(mockClient.addGroupMember).toHaveBeenCalledWith('g1', 'u1');
        expect(logDebug).toHaveBeenCalledWith('error on addGroupMember', 'Full error message');
        expect(result).toEqual({error});
    });
});

describe('removeGroupMember', () => {
    it('should removeGroupMember successfully', async () => {
        await operator.handleGroupMemberships({
            groupMemberships: [{id: 'g1-u1', group_id: 'g1', user_id: 'u1'}],
            prepareRecordsOnly: false,
        });
        mockClient.removeGroupMember.mockResolvedValue(undefined);

        const result = await removeGroupMember(serverUrl, 'g1', 'u1');

        expect(mockClient.removeGroupMember).toHaveBeenCalledWith('g1', 'u1');
        expect(result).toEqual({membership: {id: 'g1-u1'}});
        expect(await queryGroupMembershipForGroup(database, 'g1').fetch()).toHaveLength(0);
    });

    it('should handle error during removeGroupMember', async () => {
        const error = new Error('Test error');
        mockClient.removeGroupMember.mockRejectedValue(error);
        (getFullErrorMessage as jest.Mock).mockReturnValue('Full error message');

        const result = await removeGroupMember(serverUrl, 'g1', 'u1');

        expect(mockClient.removeGroupMember).toHaveBeenCalledWith('g1', 'u1');
        expect(logDebug).toHaveBeenCalledWith('error on removeGroupMember', 'Full error message');
        expect(result).toEqual({error});
    });
});
