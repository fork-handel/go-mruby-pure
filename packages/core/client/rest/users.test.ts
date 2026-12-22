jest.mock('@plaatfm/core/lib/traces', () => ({
    inject: (headers: Record<string, string>) => headers,
    trace: async (_name: string, _attrs: any, fn: any) => fn({set: jest.fn()}),
}));

import TestHelper from '@test/test_helper';

import type ClientBase from '@plaatfm/core/client/base';
import type {ClientUsersMix} from '@plaatfm/core/client/rest/users';

describe('ClientUsers', () => {
    let client: ClientUsersMix & ClientBase;

    beforeAll(() => {
        client = TestHelper.createClient();
        client.doFetch = jest.fn();
    });

    test('getMe', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/me');
        const expectedOptions = {method: 'get'};
        jest.mocked(client.doFetch).mockResolvedValueOnce({id: 'u1'});

        const me = await client.getMe();

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(me).toEqual({id: 'u1'});
    });

    test('listUsers', async () => {
        const expectedUrl = `${client.getGraphUrl('/v1.0/users')}?$search=${encodeURIComponent('"bob"')}&$expand=appRoleAssignments,memberOf`;
        const expectedOptions = {method: 'get'};
        jest.mocked(client.doFetch).mockResolvedValueOnce({value: [{id: 'u1'}]});

        const users = await client.listUsers('bob');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(users).toEqual([{id: 'u1'}]);
    });

    test('getUser', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/users/u1?$expand=appRoleAssignments,memberOf');
        const expectedOptions = {method: 'get'};
        jest.mocked(client.doFetch).mockResolvedValueOnce({id: 'u1'});

        const user = await client.getUser('u1');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(user).toEqual({id: 'u1'});
    });

    test('createUser', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/users');
        const newUser = {
            onPremisesSamAccountName: 'bob',
            displayName: 'Bob',
            mail: 'bob@example.com',
            passwordProfile: {password: 'secret'},
        };
        const expectedOptions = {method: 'post', body: newUser};
        jest.mocked(client.doFetch).mockResolvedValueOnce({id: 'u1'});

        const user = await client.createUser(newUser);

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(user).toEqual({id: 'u1'});
    });

    test('updateUser', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/users/u1');
        const expectedOptions = {method: 'patch', body: {displayName: 'Bobby'}};
        jest.mocked(client.doFetch).mockResolvedValueOnce({id: 'u1', displayName: 'Bobby'});

        const user = await client.updateUser('u1', {displayName: 'Bobby'});

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(user).toEqual({id: 'u1', displayName: 'Bobby'});
    });

    test('deleteUser', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/users/u1');
        const expectedOptions = {method: 'delete'};

        await client.deleteUser('u1');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });

    test('updateMe', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/me');
        const expectedOptions = {method: 'patch', body: {displayName: 'Bobby'}};
        jest.mocked(client.doFetch).mockResolvedValueOnce({id: 'u1', displayName: 'Bobby'});

        const me = await client.updateMe({displayName: 'Bobby'});

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(me).toEqual({id: 'u1', displayName: 'Bobby'});
    });

    test('changeOwnPassword', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/me/changePassword');
        const expectedOptions = {method: 'post', body: {currentPassword: 'old', newPassword: 'new'}};

        await client.changeOwnPassword('old', 'new');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });

    test('exportPersonalData', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/users/u1/exportPersonalData');
        const expectedOptions = {method: 'post', body: {storageLocation: 'onedrive'}};

        await client.exportPersonalData('u1', 'onedrive');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });

    test('createUserAppRoleAssignment', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/users/u1/appRoleAssignments');
        const expectedOptions = {
            method: 'post',
            body: {appRoleId: 'r1', resourceId: 'app1', principalId: 'u1'},
        };

        await client.createUserAppRoleAssignment('u1', {appRoleId: 'r1', resourceId: 'app1'});

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });

    test('sendActivityNotification', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/users/u1/teamwork/sendActivityNotification');
        const notification = {topic: {source: 'entityUrl', value: '/x'}};
        const expectedOptions = {method: 'post', body: notification};

        await client.sendActivityNotification('u1', notification);

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });

    test('logout', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/me');
        const expectedOptions = {method: 'post'};

        await client.logout();

        expect(client.doFetch).not.toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(client.doFetch).not.toHaveBeenCalled();
    });

    test('getSessions', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/users/u1/sessions');
        const expectedOptions = {method: 'get'};

        const sessions = await client.getSessions('u1');

        expect(client.doFetch).not.toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(client.doFetch).not.toHaveBeenCalled();
        expect(sessions).toEqual([]);
    });
});
