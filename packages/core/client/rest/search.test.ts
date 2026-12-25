jest.mock('@plaatfm/core/lib/traces', () => ({
    inject: (headers: Record<string, string>) => headers,
    trace: async (_name: string, _attrs: any, fn: any) => fn({set: jest.fn()}),
}));
jest.mock('@plaatfm/core/managers/network_manager', () => ({__esModule: true, default: {fetchDavWithRefresh: jest.fn()}}));


import TestHelper from '@test/test_helper';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {PROPS} from '@plaatfm/core/client/rest/webdav';

import type ClientBase from '@plaatfm/core/client/base';
import type {ClientSearchMix} from '@plaatfm/core/client/rest/search';
import {getFirstCall} from '@test/mock_helpers';

describe('ClientSearch', () => {
    let client: ClientSearchMix & ClientBase;

    beforeAll(() => {
        client = TestHelper.createClient();
            });

    test('search', async () => {
        const expectedUrl = client.getDavUrl('/spaces/');
        const expectedOptions = {
            method: 'REPORT',
            headers: {...client.getRequestHeaders('report'), 'Content-Type': 'application/xml'},
            body:
                `<?xml version="1.0"?><oc:search-files xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns">` +
                `<d:prop>${PROPS}</d:prop><oc:search><oc:pattern>file</oc:pattern>` +
                `<oc:limit>30</oc:limit></oc:search></oc:search-files>`,
        };
        const xml = `<?xml version="1.0"?><d:multistatus xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns"><d:response><d:href>/dav/spaces/d1/file.txt</d:href><d:propstat><d:prop><oc:fileid>f1</oc:fileid><oc:name>file.txt</oc:name><d:getcontentlength>1</d:getcontentlength></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response></d:multistatus>`;
        jest.mocked(NetworkManager.fetchDavWithRefresh).mockResolvedValueOnce({
            ok: true,
            code: 207,
            headers: {'content-range': 'items 0-0/1'},
            data: xml,
        });

        const result = await client.search('file', 30);

        expect(NetworkManager.fetchDavWithRefresh).toHaveBeenCalledWith(
            client,
            expectedUrl,
            expect.any(Function),
            'https://example.com',
        );
        const makeInit = getFirstCall(jest.mocked(NetworkManager.fetchDavWithRefresh))[2];
        expect(makeInit()).toEqual(expectedOptions);
        expect(result.totalResults).toBe(1);
        expect(result.resources[0].id).toBe('f1');
    });

    it('should omit the search limit when it is null', async () => {
        const xml = `<?xml version="1.0"?><d:multistatus xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns"></d:multistatus>`;
        jest.mocked(NetworkManager.fetchDavWithRefresh).mockResolvedValueOnce({ok: true, code: 207, headers: {}, data: xml});

        await client.search('is:favorite', null);

        const makeInit = getFirstCall(jest.mocked(NetworkManager.fetchDavWithRefresh))[2];
        const body = makeInit().body as string;
        expect(body).toContain('<oc:pattern>is:favorite</oc:pattern>');
        expect(body).not.toContain('<oc:limit>');
    });
});
