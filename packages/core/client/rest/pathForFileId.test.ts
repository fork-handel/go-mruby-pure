jest.mock('@plaatfm/core/lib/traces', () => ({
    inject: (headers: Record<string, string>) => headers,
    trace: async (_name: string, _attrs: any, fn: any) => fn({set: jest.fn()}),
}));
jest.mock('@plaatfm/core/managers/network_manager', () => ({__esModule: true, default: {fetchDavWithRefresh: jest.fn()}}));


import TestHelper from '@test/test_helper';
import NetworkManager from '@plaatfm/core/managers/network_manager';

import type ClientBase from '@plaatfm/core/client/base';
import type {ClientPathForFileIdMix} from '@plaatfm/core/client/rest/pathForFileId';
import {getFirstCall} from '@test/mock_helpers';

describe('ClientPathForFileId', () => {
    let client: ClientPathForFileIdMix & ClientBase;

    beforeAll(() => {
        client = TestHelper.createClient();
            });

    test('getPathForFileId', async () => {
        const expectedUrl = client.getDavUrl('/meta/abc');
        const expectedOptions = {
            method: 'PROPFIND',
            headers: {...client.getRequestHeaders('propfind'), Depth: '0', 'Content-Type': 'application/xml'},
            body:
                `<?xml version="1.0"?><d:propfind xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns">` +
                `<d:prop><oc:meta-path-for-user/></d:prop></d:propfind>`,
        };
        const xml = `<?xml version="1.0"?><d:multistatus xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns"><d:response><d:href>/dav/meta/abc</d:href><d:propstat><d:prop><oc:meta-path-for-user>/foo/bar</oc:meta-path-for-user></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response></d:multistatus>`;
        jest.mocked(NetworkManager.fetchDavWithRefresh).mockResolvedValueOnce({ok: true, code: 207, headers: {}, data: xml});

        const path = await client.getPathForFileId('abc');

        expect(NetworkManager.fetchDavWithRefresh).toHaveBeenCalledWith(
            client,
            expectedUrl,
            expect.any(Function),
            'https://example.com',
        );
        const makeInit = getFirstCall(jest.mocked(NetworkManager.fetchDavWithRefresh))[2];
        expect(makeInit()).toEqual(expectedOptions);
        expect(path).toBe('/foo/bar');
    });
});
