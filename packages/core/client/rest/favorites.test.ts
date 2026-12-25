jest.mock('@plaatfm/core/lib/traces', () => ({
    inject: (headers: Record<string, string>) => headers,
    trace: async (_name: string, _attrs: any, fn: any) => fn({set: jest.fn()}),
}));
jest.mock('@plaatfm/core/managers/network_manager', () => ({__esModule: true, default: {fetchDavWithRefresh: jest.fn()}}));


import TestHelper from '@test/test_helper';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getFirstCall} from '@test/mock_helpers';

import type ClientBase from '@plaatfm/core/client/base';
import type {ClientFavoritesMix} from '@plaatfm/core/client/rest/favorites';
import type {ClientSearchMix} from '@plaatfm/core/client/rest/search';

describe('ClientFavorites', () => {
    let client: ClientFavoritesMix & ClientSearchMix & ClientBase;

    beforeAll(() => {
        client = TestHelper.createClient();
            });

    test('getFavorites', async () => {
        const expectedUrl = client.getDavUrl('/spaces/');
        const expectedOptions = {method: 'REPORT'};
        const xml = `<?xml version="1.0"?><d:multistatus xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns"><d:response><d:href>/dav/spaces/d1/fav.txt</d:href><d:propstat><d:prop><oc:fileid>f1</oc:fileid><oc:name>fav.txt</oc:name></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response></d:multistatus>`;
        jest.mocked(NetworkManager.fetchDavWithRefresh).mockResolvedValueOnce({ok: true, code: 207, headers: {}, data: xml});

        const resources = await client.getFavorites();

        expect(NetworkManager.fetchDavWithRefresh).toHaveBeenCalledWith(
            client,
            expectedUrl,
            expect.any(Function),
            'https://example.com',
        );
        const makeInit = getFirstCall(jest.mocked(NetworkManager.fetchDavWithRefresh))[2];
        expect(makeInit()).toEqual(expect.objectContaining(expectedOptions));
        expect(makeInit().body as string).toContain('<oc:pattern>is:favorite</oc:pattern>');
        expect(resources[0].id).toBe('f1');
    });
});
