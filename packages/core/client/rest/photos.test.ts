jest.mock('@plaatfm/core/lib/traces', () => ({
    inject: (headers: Record<string, string>) => headers,
    trace: async (_name: string, _attrs: any, fn: any) => fn({set: jest.fn()}),
}));

import TestHelper from '@test/test_helper';

import type ClientBase from '@plaatfm/core/client/base';
import type {ClientPhotosMix} from '@plaatfm/core/client/rest/photos';

describe('ClientPhotos', () => {
    let client: ClientPhotosMix & ClientBase;

    beforeAll(() => {
        client = TestHelper.createClient();
        client.doFetch = jest.fn();
    });

    test('ownPhotoSource', () => {
        const src = client.ownPhotoSource();

        expect(src.uri).toBe('https://example.com/graph/v1.0/me/photo/$value');
        expect(src.headers).toBeDefined();
    });

    test('userPhotoSource', () => {
        const src = client.userPhotoSource('user1');

        expect(src.uri).toBe('https://example.com/graph/v1.0/users/user1/photo/$value');
        expect(src.headers).toBeDefined();
    });

    test('deleteOwnUserPhoto', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/me/photo/$value');
        const expectedOptions = {method: 'delete'};

        await client.deleteOwnUserPhoto();

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });

    test('updateOwnUserPhoto', async () => {
        const expectedUrl = client.getGraphUrl('/v1.0/me/photo/$value');
        const body = new ArrayBuffer(3);
        const expectedOptions = {method: 'PATCH', headers: {'Content-Type': 'image/jpeg'}, body};

        await client.updateOwnUserPhoto(body);

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });
});
