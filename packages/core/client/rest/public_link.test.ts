jest.mock('@plaatfm/core/managers/network_manager', () => ({
    __esModule: true,
    default: {getApiClient: jest.fn()},
}));

import {getLinkSignature, linkAuthHeaders, linkSource, listLink} from '@plaatfm/core/client/rest/public_link';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getFirstCall} from '@test/mock_helpers';

const XML = `<?xml version="1.0"?><d:multistatus xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns"><d:response><d:href>/dav/public-files/tok/</d:href><d:propstat><d:prop><oc:fileid>root</oc:fileid><oc:name>Share</oc:name><d:resourcetype><d:collection/></d:resourcetype></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response></d:multistatus>`;

describe('public link DAV', () => {
    const davRequest = jest.fn();

    beforeEach(() => {
        davRequest.mockResolvedValue({ok: true, code: 200, headers: {}, data: XML});
        (NetworkManager.getApiClient as jest.Mock).mockResolvedValue({request: davRequest});
    });
    afterEach(() => {
        jest.resetAllMocks();
    });

    test('open links carry no Authorization header', async () => {
        await listLink('https://example.com', 'public-link', 'tok');

        const [endpoint, method, options] = getFirstCall(davRequest);
        expect(endpoint).toBe('/dav/public-files/tok');
        expect(method).toBe('PROPFIND');
        expect(options.headers.Authorization).toBeUndefined();
    });

    test('password-protected links use Basic auth as user `public`', async () => {
        await listLink('https://example.com', 'public-link', 'tok', '/', {password: 'secret'});

        const [, , options] = getFirstCall(davRequest);
        expect(options.headers.Authorization).toBe('Basic cHVibGljOnNlY3JldA==');
    });

    test('linkSource includes the password header for previews and downloads', () => {
        const source = linkSource('https://example.com', 'public-link', 'tok', '/a b.txt', linkAuthHeaders('secret'));
        expect(source.uri).toBe('https://example.com/dav/public-files/tok/a%20b.txt');
        expect(source.headers.Authorization).toBe('Basic cHVibGljOnNlY3JldA==');
    });

    test('getLinkSignature reads the signature-auth property', async () => {
        const xml = `<?xml version="1.0"?><d:multistatus xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns"><d:response><d:href>/dav/public-files/tok/</d:href><d:propstat><d:prop><oc:signature-auth><oc:signature>sig-1</oc:signature><oc:expiration>2026-01-01T00:00:00Z</oc:expiration></oc:signature-auth></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response></d:multistatus>`;
        davRequest.mockResolvedValue({ok: true, code: 200, headers: {}, data: xml});

        const signature = await getLinkSignature('https://example.com', 'public-link', 'tok', 'secret');

        expect(signature).toEqual({signature: 'sig-1', expiration: '2026-01-01T00:00:00Z'});
        const [endpoint, , options] = getFirstCall(davRequest);
        expect(endpoint).toBe('/dav/public-files/tok');
        expect(options.headers.Authorization).toBe('Basic cHVibGljOnNlY3JldA==');
        expect(options.body).toContain('signature-auth');
    });

    test('a 401 keeps its status so callers can ask for a password', async () => {
        davRequest.mockResolvedValue({ok: false, code: 401, headers: {}, data: ''});

        await expect(listLink('https://example.com', 'public-link', 'tok')).rejects.toMatchObject({status: 401});
    });

    test('a failed request does not put the link token or file name in its message', async () => {
        davRequest.mockResolvedValue({ok: false, code: 404, headers: {}, data: ''});

        await expect(listLink('https://example.com', 'public-link', 'tok', '/salary.pdf')).rejects.toThrow(
            '404 /dav/public-files/<filtered>/<filtered>',
        );
    });
});
