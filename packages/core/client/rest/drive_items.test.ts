jest.mock('@plaatfm/core/lib/traces', () => ({
    inject: (headers: Record<string, string>) => headers,
    trace: async (_name: string, _attrs: any, fn: any) => fn({set: jest.fn()}),
}));

import TestHelper from '@test/test_helper';

import type ClientBase from '@plaatfm/core/client/base';
import type {ClientDriveItemsMix} from '@plaatfm/core/client/rest/drive_items';

describe('ClientDriveItems', () => {
    let client: ClientDriveItemsMix & ClientBase;

    beforeAll(() => {
        client = TestHelper.createClient();
        client.doFetch = jest.fn();
    });

    test('getDriveItem', async () => {
        const expectedUrl = client.getGraphUrl('/v1beta1/drives/d1/items/i1');
        const expectedOptions = {method: 'get'};
        jest.mocked(client.doFetch).mockResolvedValueOnce({id: 'i1'});

        const item = await client.getDriveItem('d1', 'i1');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(item).toEqual({id: 'i1'});
    });

    test('getSharedWithMe', async () => {
        const expectedUrl = client.getGraphUrl('/v1beta1/me/drive/sharedWithMe');
        const expectedOptions = {method: 'get'};
        jest.mocked(client.doFetch).mockResolvedValueOnce({value: [{id: 's1'}]});

        const items = await client.getSharedWithMe();

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(items).toEqual([{id: 's1'}]);
    });

    test('getSharedByMe', async () => {
        const expectedUrl = client.getGraphUrl('/v1beta1/me/drive/sharedByMe');
        const expectedOptions = {method: 'get'};
        jest.mocked(client.doFetch).mockResolvedValueOnce({value: [{id: 's1'}]});

        const items = await client.getSharedByMe();

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(items).toEqual([{id: 's1'}]);
    });

    test('followDriveItem', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/me/drive/items/i1/follow');
        const expectedOptions = {method: 'post'};

        await client.followDriveItem('i1');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });

    test('unfollowDriveItem', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/me/drive/following/i1');
        const expectedOptions = {method: 'delete'};

        await client.unfollowDriveItem('i1');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });

    test('mountShare', async () => {
        const expectedUrl = client.getGraphUrl('/v1beta1/drives/d1/root/children');
        const expectedOptions = {method: 'post', body: {name: 'shared', remoteItem: {id: 'remote1'}}};
        jest.mocked(client.doFetch).mockResolvedValueOnce({id: 'i2'});

        const mounted = await client.mountShare('d1', 'shared', 'remote1');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(mounted).toEqual({id: 'i2'});
    });

    test('unmountShare', async () => {
        const expectedUrl = client.getGraphUrl('/v1beta1/drives/d1/items/i1');
        const expectedOptions = {method: 'delete'};

        await client.unmountShare('d1', 'i1');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });

    test('setShareHidden', async () => {
        const expectedUrl = client.getGraphUrl('/v1beta1/drives/d1/items/i1');
        const expectedOptions = {method: 'patch', body: {'@UI.Hidden': true}};
        jest.mocked(client.doFetch).mockResolvedValueOnce({id: 'i1'});

        const item = await client.setShareHidden('d1', 'i1', true);

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(item).toEqual({id: 'i1'});
    });
});
