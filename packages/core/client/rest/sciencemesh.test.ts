jest.mock('@plaatfm/core/lib/traces', () => ({
    inject: (headers: Record<string, string>) => headers,
    trace: async (_name: string, _attrs: any, fn: any) => fn({set: jest.fn()}),
}));

import TestHelper from '@test/test_helper';

import type ClientBase from '@plaatfm/core/client/base';
import type {ClientScienceMeshMix} from '@plaatfm/core/client/rest/sciencemesh';

describe('ClientScienceMesh', () => {
    let client: ClientScienceMeshMix & ClientBase;

    beforeAll(() => {
        client = TestHelper.createClient();
        client.doFetch = jest.fn();
    });

    test('generateScienceMeshInvite', async () => {
        const expectedUrl = `${client.getBaseUrl()}/sciencemesh/generate-invite`;
        const expectedOptions = {method: 'post', body: {description: 'Alice'}};
        jest.mocked(client.doFetch).mockResolvedValueOnce({token: 't1'});

        const invite = await client.generateScienceMeshInvite('Alice');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(invite).toEqual({token: 't1'});
    });

    test('listScienceMeshInvites', async () => {
        const expectedUrl = `${client.getBaseUrl()}/sciencemesh/list-invite`;
        const expectedOptions = {method: 'get'};
        jest.mocked(client.doFetch).mockResolvedValueOnce([{token: 't1'}] as any);

        const invites = await client.listScienceMeshInvites();

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(invites).toEqual([{token: 't1'}]);
    });

    test('acceptScienceMeshInvite', async () => {
        const expectedUrl = `${client.getBaseUrl()}/sciencemesh/accept-invite`;
        const expectedOptions = {method: 'post', body: {token: 't1', providerDomain: 'example.org'}};

        await client.acceptScienceMeshInvite('t1', 'example.org');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });

    test('findAcceptedScienceMeshUsers', async () => {
        const expectedUrl = `${client.getBaseUrl()}/sciencemesh/find-accepted-users`;
        const expectedOptions = {method: 'get'};
        jest.mocked(client.doFetch).mockResolvedValueOnce([{user_id: 'u1'}] as any);

        const users = await client.findAcceptedScienceMeshUsers();

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(users).toEqual([{user_id: 'u1'}]);
    });

    test('deleteAcceptedScienceMeshUser', async () => {
        const expectedUrl = `${client.getBaseUrl()}/sciencemesh/delete-accepted-user`;
        const expectedOptions = {method: 'delete', body: {idp: 'example.org', user_id: 'u1'}};

        await client.deleteAcceptedScienceMeshUser('example.org', 'u1');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });

    test('listScienceMeshFederations', async () => {
        const expectedUrl = `${client.getBaseUrl()}/sciencemesh/federations`;
        const expectedOptions = {method: 'get'};
        const federations = [{federation: 'example.org', servers: []}];
        jest.mocked(client.doFetch).mockResolvedValueOnce(federations as any);

        const result = await client.listScienceMeshFederations();

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(result).toEqual(federations);
    });

    test('discoverScienceMeshProvider', async () => {
        const expectedUrl = `${client.getBaseUrl()}/sciencemesh/discover`;
        const expectedOptions = {method: 'post', body: {domain: 'example.org'}};
        jest.mocked(client.doFetch).mockResolvedValueOnce({inviteAcceptDialog: 'hi'});

        const result = await client.discoverScienceMeshProvider('example.org');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(result).toEqual({inviteAcceptDialog: 'hi'});
    });
});
