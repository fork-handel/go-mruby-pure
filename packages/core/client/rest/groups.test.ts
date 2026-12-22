jest.mock('@plaatfm/core/lib/traces', () => ({
    inject: (headers: Record<string, string>) => headers,
    trace: async (_name: string, _attrs: any, fn: any) => fn({set: jest.fn()}),
}));

import TestHelper from '@test/test_helper';

import type ClientBase from '@plaatfm/core/client/base';
import type {ClientGroupsMix} from '@plaatfm/core/client/rest/groups';

describe('ClientGroups', () => {
    let client: ClientGroupsMix & ClientBase;

    beforeAll(() => {
        client = TestHelper.createClient();
        client.doFetch = jest.fn();
    });

    test('listGroups', async () => {
        const expectedUrl = `${client.getGraphUrl('/v1.0/groups')}?$search=${encodeURIComponent('"eng"')}`;
        const expectedOptions = {method: 'get'};
        jest.mocked(client.doFetch).mockResolvedValueOnce({value: [{id: 'g1'}]});

        const groups = await client.listGroups('eng');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(groups).toEqual([{id: 'g1'}]);
    });

    test('getGroup', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/groups/g1');
        const expectedOptions = {method: 'get'};
        jest.mocked(client.doFetch).mockResolvedValueOnce({id: 'g1'});

        const group = await client.getGroup('g1');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(group).toEqual({id: 'g1'});
    });

    test('createGroup', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/groups');
        const expectedOptions = {method: 'post', body: {displayName: 'Eng'}};
        jest.mocked(client.doFetch).mockResolvedValueOnce({id: 'g1', displayName: 'Eng'});

        const group = await client.createGroup({displayName: 'Eng'});

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(group).toEqual({id: 'g1', displayName: 'Eng'});
    });

    test('updateGroup', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/groups/g1');
        const expectedOptions = {method: 'patch', body: {displayName: 'Engineering'}};

        await client.updateGroup('g1', {displayName: 'Engineering'});

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });

    test('deleteGroup', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/groups/g1');
        const expectedOptions = {method: 'delete'};

        await client.deleteGroup('g1');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });

    test('listGroupMembers', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/groups/g1/members');
        const expectedOptions = {method: 'get'};
        jest.mocked(client.doFetch).mockResolvedValueOnce([{id: 'u1'}] as any);

        const members = await client.listGroupMembers('g1');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(members).toEqual([{id: 'u1'}]);
    });

    test('addGroupMember', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/groups/g1/members/$ref');
        const expectedOptions = {method: 'post', body: {'@odata.id': client.getGraphUrl('/v1.0/users/u1')}};

        await client.addGroupMember('g1', 'u1');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });

    test('removeGroupMember', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/groups/g1/members/u1/$ref');
        const expectedOptions = {method: 'delete'};

        await client.removeGroupMember('g1', 'u1');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });
});
