import {getLinkSignature, linkAuthHeaders, linkSource, listLink} from '@plaatfm/core/client/rest/public_link';
import {getFirstCall} from '@test/mock_helpers';

const XML = `<?xml version="1.0"?><d:multistatus xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns"><d:response><d:href>/dav/public-files/tok/</d:href><d:propstat><d:prop><oc:fileid>root</oc:fileid><oc:name>Share</oc:name><d:resourcetype><d:collection/></d:resourcetype></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response></d:multistatus>`;

describe('public link DAV', () => {
    const originalFetch = global.fetch;
    beforeEach(() => {
        global.fetch = jest.fn().mockResolvedValue({
            ok: true,
            status: 200,
            url: 'https://example.com/dav/public-files/tok/',
            text: async () => XML,
        });
    });
    afterEach(() => {
        global.fetch = originalFetch;
        jest.resetAllMocks();
    });

    test('open links carry no Authorization header', async () => {
        await listLink('https://example.com', 'public-link', 'tok');

        const [, init] = getFirstCall(global.fetch as jest.Mock);
        expect(init.headers.Authorization).toBeUndefined();
        expect(getFirstCall(global.fetch as jest.Mock)[0]).toBe('https://example.com/dav/public-files/tok');
    });

    test('password-protected links use Basic auth as user `public`', async () => {
        await listLink('https://example.com', 'public-link', 'tok', '/', {password: 'secret'});

        const [, init] = getFirstCall(global.fetch as jest.Mock);
        expect(init.headers.Authorization).toBe('Basic cHVibGljOnNlY3JldA==');
    });

    test('linkSource includes the password header for previews and downloads', () => {
        const source = linkSource('https://example.com', 'public-link', 'tok', '/a b.txt', linkAuthHeaders('secret'));
        expect(source.uri).toBe('https://example.com/dav/public-files/tok/a%20b.txt');
        expect(source.headers.Authorization).toBe('Basic cHVibGljOnNlY3JldA==');
    });

    test('getLinkSignature reads the signature-auth property', async () => {
        const xml = `<?xml version="1.0"?><d:multistatus xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns"><d:response><d:href>/dav/public-files/tok/</d:href><d:propstat><d:prop><oc:signature-auth><oc:signature>sig-1</oc:signature><oc:expiration>2026-01-01T00:00:00Z</oc:expiration></oc:signature-auth></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response></d:multistatus>`;
        (global.fetch as jest.Mock).mockResolvedValue({
            ok: true,
            status: 200,
            url: 'https://example.com/dav/public-files/tok/',
            text: async () => xml,
        });

        const signature = await getLinkSignature('https://example.com', 'public-link', 'tok', 'secret');

        expect(signature).toEqual({signature: 'sig-1', expiration: '2026-01-01T00:00:00Z'});
        const [url, init] = getFirstCall(global.fetch as jest.Mock);
        expect(url).toBe('https://example.com/dav/public-files/tok');
        expect(init.headers.Authorization).toBe('Basic cHVibGljOnNlY3JldA==');
        expect(init.body).toContain('signature-auth');
    });

    test('a 401 keeps its status so callers can ask for a password', async () => {
        (global.fetch as jest.Mock).mockResolvedValue({
            ok: false,
            status: 401,
            url: 'https://example.com/dav/public-files/tok/',
        });

        await expect(listLink('https://example.com', 'public-link', 'tok')).rejects.toMatchObject({status: 401});
    });

    test('a failed request does not put the link token or file name in its message', async () => {
        (global.fetch as jest.Mock).mockResolvedValue({
            ok: false,
            status: 404,
            url: 'https://example.com/dav/public-files/tok/salary.pdf',
        });

        await expect(listLink('https://example.com', 'public-link', 'tok', '/salary.pdf')).rejects.toThrow(
            '404 /dav/public-files/<filtered>/<filtered>',
        );
    });
});
