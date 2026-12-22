jest.mock('@plaatfm/core/lib/traces', () => ({
    inject: (headers: Record<string, string>) => headers,
    trace: async (_name: string, _attrs: any, fn: any) => fn({set: jest.fn()}),
}));

import TestHelper from '@test/test_helper';

import type ClientBase from '@plaatfm/core/client/base';
import type {ClientPermissionsMix} from '@plaatfm/core/client/rest/permissions';

describe('ClientPermissions', () => {
    let client: ClientPermissionsMix & ClientBase;

    beforeAll(() => {
        client = TestHelper.createClient();
        client.doFetch = jest.fn();
    });

    test('listPermissions', async () => {
        const expectedUrl = client.getGraphUrl('/v1beta1/drives/d1/items/i1/permissions');
        const expectedOptions = {method: 'get'};
        jest.mocked(client.doFetch).mockResolvedValueOnce({value: [{id: 'p1'}]});

        const permissions = await client.listPermissions('d1', 'i1');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(permissions).toEqual([{id: 'p1'}]);
    });

    test('listPermissionsAndRoles', async () => {
        const expectedUrl = client.getGraphUrl('/v1beta1/drives/d1/root/permissions');
        const expectedOptions = {method: 'get'};
        jest.mocked(client.doFetch).mockResolvedValueOnce({
            value: [{id: 'p1'}],
            '@libre.graph.permissions.roles.allowedValues': [{id: 'r1'}],
        });

        const result = await client.listPermissionsAndRoles('d1');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(result).toEqual({permissions: [{id: 'p1'}], roles: [{id: 'r1'}]});
    });

    test('getPermission', async () => {
        const expectedUrl = client.getGraphUrl('/v1beta1/drives/d1/items/i1/permissions/p1');
        const expectedOptions = {method: 'get'};
        jest.mocked(client.doFetch).mockResolvedValueOnce({id: 'p1'});

        const permission = await client.getPermission('d1', 'i1', 'p1');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(permission).toEqual({id: 'p1'});
    });

    test('getRoleDefinitions', async () => {
        const expectedUrl = client.getGraphUrl('/v1beta1/roleManagement/permissions/roleDefinitions');
        const expectedOptions = {method: 'get'};
        jest.mocked(client.doFetch).mockResolvedValueOnce([{id: 'r1'}] as any);

        const roles = await client.getRoleDefinitions();

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(roles).toEqual([{id: 'r1'}]);
    });

    test('invite', async () => {
        const expectedUrl = client.getGraphUrl('/v1beta1/drives/d1/root/invite');
        const recipients = [{objectId: 'u1', '@libre.graph.recipient.type': 'user' as const}];
        const expectedOptions = {method: 'post', body: {recipients, roles: ['r1'], expirationDateTime: undefined}};
        jest.mocked(client.doFetch).mockResolvedValueOnce({value: [{id: 'p1'}]});

        const permissions = await client.invite('d1', undefined, recipients, ['r1']);

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(permissions).toEqual([{id: 'p1'}]);
    });

    test('updatePermission', async () => {
        const expectedUrl = client.getGraphUrl('/v1beta1/drives/d1/items/i1/permissions/p1');
        const expectedOptions = {method: 'patch', body: {roles: ['r2']}};
        jest.mocked(client.doFetch).mockResolvedValueOnce({id: 'p1', roles: ['r2']});

        const permission = await client.updatePermission('d1', 'i1', 'p1', {roles: ['r2']});

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(permission).toEqual({id: 'p1', roles: ['r2']});
    });

    test('deletePermission', async () => {
        const expectedUrl = client.getGraphUrl('/v1beta1/drives/d1/items/i1/permissions/p1');
        const expectedOptions = {method: 'delete'};

        await client.deletePermission('d1', 'i1', 'p1');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });

    test('createLink', async () => {
        const expectedUrl = client.getGraphUrl('/v1beta1/drives/d1/items/i1/createLink');
        const expectedOptions = {method: 'post', body: {type: 'view'}};
        jest.mocked(client.doFetch).mockResolvedValueOnce({id: 'p1'});

        const permission = await client.createLink('d1', 'i1', {type: 'view'});

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(permission).toEqual({id: 'p1'});
    });

    test('setLinkPassword', async () => {
        const expectedUrl = client.getGraphUrl('/v1beta1/drives/d1/items/i1/permissions/p1/setPassword');
        const expectedOptions = {method: 'post', body: {password: 'secret'}};
        jest.mocked(client.doFetch).mockResolvedValueOnce({id: 'p1'});

        const permission = await client.setLinkPassword('d1', 'i1', 'p1', 'secret');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(permission).toEqual({id: 'p1'});
    });
});
