jest.mock('@plaatfm/core/lib/traces', () => ({
    inject: (headers: Record<string, string>) => headers,
    trace: async (_name: string, _attrs: any, fn: any) => fn({set: jest.fn()}),
}));
jest.mock('@plaatfm/core/managers/network_manager', () => ({__esModule: true, default: {fetchDavWithRefresh: jest.fn()}}));


import TestHelper from '@test/test_helper';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getFirstCall} from '@test/mock_helpers';
import {PROPS, TRASH_PROPS, spacesPath} from '@plaatfm/core/client/rest/webdav';

import type ClientBase from '@plaatfm/core/client/base';
import type {ClientWebdavMix} from '@plaatfm/core/client/rest/webdav';

const davResponse = (data: unknown, headers: Record<string, string> = {}) => ({ok: true, code: 207, headers, data});

const entryXml = (href: string, props = '') =>
    `<d:response><d:href>${href}</d:href><d:propstat><d:prop>${props}</d:prop>` +
    `<d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response>`;

const multistatus = (...entries: string[]) =>
    `<?xml version="1.0"?><d:multistatus xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns">${entries.join('')}</d:multistatus>`;

describe('ClientWebdav', () => {
    let client: ClientWebdavMix & ClientBase;

    beforeAll(() => {
        client = TestHelper.createClient();
        client.doFetch = jest.fn();
            });

    test('propfind', async () => {
        const expectedUrl = client.getDavUrl('/spaces/d1');
        const expectedOptions = {
            method: 'PROPFIND',
            headers: {...client.getRequestHeaders('propfind'), Depth: '1', 'Content-Type': 'application/xml'},
            body:
                `<?xml version="1.0"?><d:propfind xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns">` +
                `<d:prop><oc:fileid/></d:prop></d:propfind>`,
        };
        const xml = multistatus(entryXml('/dav/spaces/d1'));
        jest.mocked(NetworkManager.fetchDavWithRefresh).mockResolvedValueOnce(davResponse(xml));

        const result = await client.propfind('/spaces/d1', '<oc:fileid/>', 1);

        expect(NetworkManager.fetchDavWithRefresh).toHaveBeenCalledWith(
            client,
            expectedUrl,
            expect.any(Function),
            'https://example.com',
        );
        expect(getFirstCall(jest.mocked(NetworkManager.fetchDavWithRefresh))[2]()).toEqual(expectedOptions);
        expect(result).toBe(xml);
    });

    test('list', async () => {
        const expectedUrl = client.getDavUrl(spacesPath('d1', '/'));
        const expectedOptions = {
            method: 'PROPFIND',
            headers: {...client.getRequestHeaders('propfind'), Depth: '1', 'Content-Type': 'application/xml'},
            body:
                `<?xml version="1.0"?><d:propfind xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns">` +
                `<d:prop>${PROPS}</d:prop></d:propfind>`,
        };
        const xml = multistatus(
            entryXml(
                '/dav/spaces/d1',
                '<oc:fileid>d1</oc:fileid><oc:name>Space</oc:name><d:resourcetype><d:collection/></d:resourcetype>',
            ),
            entryXml(
                '/dav/spaces/d1/file.txt',
                '<oc:fileid>f1</oc:fileid><oc:name>file.txt</oc:name><d:getcontentlength>1</d:getcontentlength>',
            ),
        );
        jest.mocked(NetworkManager.fetchDavWithRefresh).mockResolvedValueOnce(davResponse(xml));

        const result = await client.list('d1');

        expect(NetworkManager.fetchDavWithRefresh).toHaveBeenCalledWith(
            client,
            expectedUrl,
            expect.any(Function),
            'https://example.com',
        );
        expect(getFirstCall(jest.mocked(NetworkManager.fetchDavWithRefresh))[2]()).toEqual(expectedOptions);
        expect(result.children[0].name).toBe('file.txt');
    });

    test('listTrash', async () => {
        const expectedUrl = client.getDavUrl('/spaces/trash-bin/d1');
        const expectedOptions = {
            method: 'PROPFIND',
            headers: {...client.getRequestHeaders('propfind'), Depth: '1', 'Content-Type': 'application/xml'},
            body:
                `<?xml version="1.0"?><d:propfind xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns">` +
                `<d:prop>${TRASH_PROPS}</d:prop></d:propfind>`,
        };
        const xml = multistatus(
            entryXml('/dav/spaces/trash-bin/d1'),
            entryXml(
                '/dav/spaces/trash-bin/d1/trashed.txt',
                '<oc:fileid>t1</oc:fileid><oc:trashbin-original-filename>gone.txt</oc:trashbin-original-filename>' +
                    '<oc:trashbin-original-location>/old</oc:trashbin-original-location>' +
                    '<oc:trashbin-delete-datetime>2026-01-01T00:00:00Z</oc:trashbin-delete-datetime>',
            ),
        );
        jest.mocked(NetworkManager.fetchDavWithRefresh).mockResolvedValueOnce(davResponse(xml));

        const trashed = await client.listTrash('d1');

        expect(NetworkManager.fetchDavWithRefresh).toHaveBeenCalledWith(
            client,
            expectedUrl,
            expect.any(Function),
            'https://example.com',
        );
        expect(getFirstCall(jest.mocked(NetworkManager.fetchDavWithRefresh))[2]()).toEqual(expectedOptions);
        expect(trashed).toHaveLength(1);
        expect(trashed[0].name).toBe('gone.txt');
    });

    test('getFile', async () => {
        const expectedUrl = client.getDavUrl(spacesPath('d1', '/file.txt'));
        const expectedOptions = {method: 'get'};
        jest.mocked(client.doFetch).mockResolvedValueOnce({data: 'hello'});

        const contents = await client.getFile('d1', '/file.txt');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions, false);
        expect(contents).toBe('hello');
    });

    test('getBytes', async () => {
        const fetchMock = jest.fn();
        globalThis.fetch = fetchMock as unknown as typeof fetch;
        const expectedUrl = client.getDavUrl(spacesPath('d1', '/file.bin'));
        const expectedOptions = {method: 'GET', headers: {...client.getRequestHeaders('get'), Range: 'bytes=2-'}};
        fetchMock.mockResolvedValueOnce({status: 200, arrayBuffer: async () => new ArrayBuffer(4)});

        const result = await client.getBytes('d1', '/file.bin', 2);

        expect(fetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
        expect(result.status).toBe(200);
        expect(result.bytes.byteLength).toBe(4);
    });

    test('putFile', async () => {
        const expectedUrl = client.getDavUrl(spacesPath('d1', '/file.txt'));
        const expectedOptions = {
            method: 'put',
            headers: {'Content-Type': 'application/octet-stream', 'If-None-Match': '*'},
            body: 'content',
        };

        await client.putFile('d1', '/file.txt', 'content');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });

    test('move', async () => {
        const expectedUrl = client.getDavUrl(spacesPath('d1', '/from.txt'));
        const expectedOptions = {
            method: 'MOVE',
            headers: {
                ...client.getRequestHeaders('MOVE'),
                Destination: client.getDavUrl(spacesPath('d1', '/to.txt')),
                Overwrite: 'F',
            },
        };
        jest.mocked(NetworkManager.fetchDavWithRefresh).mockResolvedValueOnce(davResponse(''));

        await client.move('d1', '/from.txt', '/to.txt');

        expect(NetworkManager.fetchDavWithRefresh).toHaveBeenCalledWith(
            client,
            expectedUrl,
            expect.any(Function),
            'https://example.com',
        );
        expect(getFirstCall(jest.mocked(NetworkManager.fetchDavWithRefresh))[2]()).toEqual(expectedOptions);
    });

    test('copy', async () => {
        const expectedUrl = client.getDavUrl(spacesPath('d1', '/from.txt'));
        const expectedOptions = {
            method: 'COPY',
            headers: {
                ...client.getRequestHeaders('COPY'),
                Destination: client.getDavUrl(spacesPath('d1', '/to.txt')),
                Overwrite: 'T',
            },
        };
        jest.mocked(NetworkManager.fetchDavWithRefresh).mockResolvedValueOnce(davResponse(''));

        await client.copy('d1', '/from.txt', '/to.txt', true);

        expect(NetworkManager.fetchDavWithRefresh).toHaveBeenCalledWith(
            client,
            expectedUrl,
            expect.any(Function),
            'https://example.com',
        );
        expect(getFirstCall(jest.mocked(NetworkManager.fetchDavWithRefresh))[2]()).toEqual(expectedOptions);
    });

    test('copyCrossDrive', async () => {
        const expectedUrl = client.getDavUrl(spacesPath('d1', '/from.txt'));
        const expectedOptions = {
            method: 'COPY',
            headers: {
                ...client.getRequestHeaders('COPY'),
                Destination: client.getDavUrl(spacesPath('d2', '/to.txt')),
                Overwrite: 'F',
            },
        };
        jest.mocked(NetworkManager.fetchDavWithRefresh).mockResolvedValueOnce(davResponse(''));

        await client.copyCrossDrive('d1', '/from.txt', 'd2', '/to.txt');

        expect(NetworkManager.fetchDavWithRefresh).toHaveBeenCalledWith(
            client,
            expectedUrl,
            expect.any(Function),
            'https://example.com',
        );
        expect(getFirstCall(jest.mocked(NetworkManager.fetchDavWithRefresh))[2]()).toEqual(expectedOptions);
    });

    test('mkcol', async () => {
        const expectedUrl = client.getDavUrl(spacesPath('d1', '/folder'));
        const expectedOptions = {method: 'MKCOL', headers: client.getRequestHeaders('mkcol')};
        jest.mocked(NetworkManager.fetchDavWithRefresh).mockResolvedValueOnce(davResponse(''));

        await client.mkcol('d1', '/folder');

        expect(NetworkManager.fetchDavWithRefresh).toHaveBeenCalledWith(
            client,
            expectedUrl,
            expect.any(Function),
            'https://example.com',
        );
        expect(getFirstCall(jest.mocked(NetworkManager.fetchDavWithRefresh))[2]()).toEqual(expectedOptions);
    });

    test('remove', async () => {
        const expectedUrl = client.getDavUrl(spacesPath('d1', '/file.txt'));
        const expectedOptions = {method: 'delete'};

        await client.remove('d1', '/file.txt');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });

    test('emptyTrash', async () => {
        const expectedUrl = client.getDavUrl('/spaces/trash-bin/d1');
        const expectedOptions = {method: 'delete'};

        await client.emptyTrash('d1');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });

    test('restore', async () => {
        const expectedUrl = client.getDavUrl('/spaces/trash-bin/d1/trashed.txt');
        const expectedOptions = {
            method: 'MOVE',
            headers: {
                ...client.getRequestHeaders('MOVE'),
                Destination: client.getDavUrl(spacesPath('d1', '/restored.txt')),
                Overwrite: 'F',
            },
        };
        jest.mocked(NetworkManager.fetchDavWithRefresh).mockResolvedValueOnce(davResponse(''));

        await client.restore('d1', 'trashed.txt', '/restored.txt');

        expect(NetworkManager.fetchDavWithRefresh).toHaveBeenCalledWith(
            client,
            expectedUrl,
            expect.any(Function),
            'https://example.com',
        );
        expect(getFirstCall(jest.mocked(NetworkManager.fetchDavWithRefresh))[2]()).toEqual(expectedOptions);
    });

    test('stat', async () => {
        const expectedUrl = client.getDavUrl(spacesPath('d1', '/file.txt'));
        const expectedOptions = {
            method: 'PROPFIND',
            headers: {...client.getRequestHeaders('propfind'), Depth: '0', 'Content-Type': 'application/xml'},
            body:
                `<?xml version="1.0"?><d:propfind xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns">` +
                `<d:prop>${PROPS}</d:prop></d:propfind>`,
        };
        const xml = multistatus(
            entryXml('/dav/spaces/d1/file.txt', '<oc:fileid>f1</oc:fileid><oc:name>file.txt</oc:name>'),
        );
        jest.mocked(NetworkManager.fetchDavWithRefresh).mockResolvedValueOnce(davResponse(xml));

        const resource = await client.stat('d1', '/file.txt');

        expect(NetworkManager.fetchDavWithRefresh).toHaveBeenCalledWith(
            client,
            expectedUrl,
            expect.any(Function),
            'https://example.com',
        );
        expect(getFirstCall(jest.mocked(NetworkManager.fetchDavWithRefresh))[2]()).toEqual(expectedOptions);
        expect(resource.id).toBe('f1');
    });

    test('exists', async () => {
        const expectedUrl = client.getDavUrl(spacesPath('d1', '/file.txt'));
        const expectedOptions = {method: 'PROPFIND'};
        const xml = multistatus(
            entryXml('/dav/spaces/d1/file.txt', '<oc:fileid>f1</oc:fileid><oc:name>file.txt</oc:name>'),
        );
        jest.mocked(NetworkManager.fetchDavWithRefresh).mockResolvedValueOnce(davResponse(xml));

        const found = await client.exists('d1', '/file.txt');

        expect(NetworkManager.fetchDavWithRefresh).toHaveBeenCalledWith(
            client,
            expectedUrl,
            expect.any(Function),
            'https://example.com',
        );
        expect(getFirstCall(jest.mocked(NetworkManager.fetchDavWithRefresh))[2]()).toEqual(
            expect.objectContaining(expectedOptions),
        );
        expect(found).toBe(true);
    });

    test('head', async () => {
        const expectedUrl = client.getDavUrl(spacesPath('d1', '/file.txt'));
        const expectedOptions = {method: 'head'};
        jest.mocked(client.doFetch).mockResolvedValueOnce({ok: true, code: 200, headers: {}});

        await client.head('d1', '/file.txt');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions, false);
    });

    test('listDeep', async () => {
        const expectedUrl = client.getDavUrl(spacesPath('d1', '/'));
        const expectedOptions = {
            method: 'PROPFIND',
            headers: {...client.getRequestHeaders('propfind'), Depth: 'infinity', 'Content-Type': 'application/xml'},
            body:
                `<?xml version="1.0"?><d:propfind xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns">` +
                `<d:prop>${PROPS}</d:prop></d:propfind>`,
        };
        const xml = multistatus(
            entryXml('/dav/spaces/d1', '<oc:fileid>d1</oc:fileid><oc:name>Space</oc:name>'),
            entryXml('/dav/spaces/d1/deep/file.txt', '<oc:fileid>f1</oc:fileid><oc:name>file.txt</oc:name>'),
        );
        jest.mocked(NetworkManager.fetchDavWithRefresh).mockResolvedValueOnce(davResponse(xml));

        const result = await client.listDeep('d1');

        expect(NetworkManager.fetchDavWithRefresh).toHaveBeenCalledWith(
            client,
            expectedUrl,
            expect.any(Function),
            'https://example.com',
        );
        expect(getFirstCall(jest.mocked(NetworkManager.fetchDavWithRefresh))[2]()).toEqual(expectedOptions);
        expect(result.children[0].name).toBe('file.txt');
    });

    test('mkcolDeep', async () => {
        const expectedUrl = client.getDavUrl(spacesPath('d1', '/a'));
        const expectedOptions = {method: 'MKCOL', headers: client.getRequestHeaders('mkcol')};
        jest.mocked(NetworkManager.fetchDavWithRefresh).mockResolvedValue(davResponse(''));

        await client.mkcolDeep('d1', '/a/b');

        expect(NetworkManager.fetchDavWithRefresh).toHaveBeenCalledWith(
            client,
            expectedUrl,
            expect.any(Function),
            'https://example.com',
        );
        expect(getFirstCall(jest.mocked(NetworkManager.fetchDavWithRefresh))[2]()).toEqual(expectedOptions);
        expect(jest.mocked(NetworkManager.fetchDavWithRefresh).mock.calls).toHaveLength(2);
    });

    test('compliance', async () => {
        const expectedUrl = client.getDavUrl(spacesPath('d1', '/'));
        const expectedOptions = {method: 'OPTIONS', headers: client.getRequestHeaders('options')};
        jest.mocked(NetworkManager.fetchDavWithRefresh).mockResolvedValueOnce(
            davResponse('', {DAV: '1, 2', Allow: 'GET, PUT'}),
        );

        const result = await client.compliance('d1');

        expect(NetworkManager.fetchDavWithRefresh).toHaveBeenCalledWith(
            client,
            expectedUrl,
            expect.any(Function),
            'https://example.com',
        );
        expect(getFirstCall(jest.mocked(NetworkManager.fetchDavWithRefresh))[2]()).toEqual(expectedOptions);
        expect(result).toEqual({compliance: ['1', '2'], methods: ['GET', 'PUT']});
    });

    test('quota', async () => {
        const expectedUrl = client.getDavUrl(spacesPath('d1', '/'));
        const expectedOptions = {method: 'PROPFIND'};
        const xml = multistatus(
            entryXml(
                '/dav/spaces/d1',
                '<d:quota-used-bytes>40</d:quota-used-bytes><d:quota-available-bytes>100</d:quota-available-bytes>',
            ),
        );
        jest.mocked(NetworkManager.fetchDavWithRefresh).mockResolvedValueOnce(davResponse(xml));

        const result = await client.quota('d1');

        expect(NetworkManager.fetchDavWithRefresh).toHaveBeenCalledWith(
            client,
            expectedUrl,
            expect.any(Function),
            'https://example.com',
        );
        expect(getFirstCall(jest.mocked(NetworkManager.fetchDavWithRefresh))[2]()).toEqual(
            expect.objectContaining(expectedOptions),
        );
        expect(result).toEqual({used: 40, available: 100});
    });

    test('lock', async () => {
        const expectedUrl = client.getDavUrl(spacesPath('d1', '/file.txt'));
        const expectedOptions = {
            method: 'LOCK',
            headers: {
                ...client.getRequestHeaders('lock'),
                Accept: 'text/plain,application/xml',
                Timeout: 'Infinite, Second-4100000000',
                'Content-Type': 'application/xml',
            },
            body:
                `<?xml version="1.0" encoding="utf-8"?><d:lockinfo xmlns:d="DAV:"><d:lockscope><d:exclusive/></d:lockscope>` +
                `<d:locktype><d:write/></d:locktype></d:lockinfo>`,
        };
        const xml =
            `<d:prop><d:lockdiscovery><d:activelock><d:locktoken><d:href>opaquelocktoken:abc</d:href></d:locktoken>` +
            `<d:timeout>Second-600</d:timeout></d:activelock></d:lockdiscovery></d:prop>`;
        jest.mocked(NetworkManager.fetchDavWithRefresh).mockResolvedValueOnce(davResponse(xml));

        const lock = await client.lock('d1', '/file.txt');

        expect(NetworkManager.fetchDavWithRefresh).toHaveBeenCalledWith(
            client,
            expectedUrl,
            expect.any(Function),
            'https://example.com',
        );
        expect(getFirstCall(jest.mocked(NetworkManager.fetchDavWithRefresh))[2]()).toEqual(expectedOptions);
        expect(lock).toEqual({token: 'opaquelocktoken:abc', timeout: 'Second-600'});
    });

    test('refreshLock', async () => {
        const expectedUrl = client.getDavUrl(spacesPath('d1', '/file.txt'));
        const expectedOptions = {
            method: 'LOCK',
            headers: {
                ...client.getRequestHeaders('lock'),
                Accept: 'text/plain,application/xml',
                Timeout: 'Infinite, Second-4100000000',
                'Content-Type': 'application/xml',
                If: '(<opaquelocktoken:abc>)',
            },
            body:
                `<?xml version="1.0" encoding="utf-8"?><d:lockinfo xmlns:d="DAV:"><d:lockscope><d:exclusive/></d:lockscope>` +
                `<d:locktype><d:write/></d:locktype></d:lockinfo>`,
        };
        const xml =
            `<d:prop><d:lockdiscovery><d:activelock><d:locktoken><d:href>opaquelocktoken:abc</d:href></d:locktoken>` +
            `<d:timeout>Second-600</d:timeout></d:activelock></d:lockdiscovery></d:prop>`;
        jest.mocked(NetworkManager.fetchDavWithRefresh).mockResolvedValueOnce(davResponse(xml));

        const lock = await client.refreshLock('d1', '/file.txt', 'opaquelocktoken:abc');

        expect(NetworkManager.fetchDavWithRefresh).toHaveBeenCalledWith(
            client,
            expectedUrl,
            expect.any(Function),
            'https://example.com',
        );
        expect(getFirstCall(jest.mocked(NetworkManager.fetchDavWithRefresh))[2]()).toEqual(expectedOptions);
        expect(lock.token).toBe('opaquelocktoken:abc');
    });

    test('unlock', async () => {
        const expectedUrl = client.getDavUrl(spacesPath('d1', '/file.txt'));
        const expectedOptions = {
            method: 'UNLOCK',
            headers: {...client.getRequestHeaders('unlock'), 'Lock-Token': '<opaquelocktoken:abc>'},
        };
        jest.mocked(NetworkManager.fetchDavWithRefresh).mockResolvedValueOnce(davResponse(''));

        await client.unlock('d1', '/file.txt', 'opaquelocktoken:abc');

        expect(NetworkManager.fetchDavWithRefresh).toHaveBeenCalledWith(
            client,
            expectedUrl,
            expect.any(Function),
            'https://example.com',
        );
        expect(getFirstCall(jest.mocked(NetworkManager.fetchDavWithRefresh))[2]()).toEqual(expectedOptions);
    });

    test('putRange', async () => {
        const expectedUrl = client.getDavUrl(spacesPath('d1', '/file.bin'));
        const expectedOptions = {
            method: 'patch',
            headers: {
                'Content-Type': 'application/x-sabredav-partialupdate',
                'Content-Length': '4',
                'X-Update-Range': 'bytes=2-5',
            },
            body: 'data',
        };

        await client.putRange('d1', '/file.bin', 2, 5, 'data');

        expect(client.doFetch).toHaveBeenCalledWith(expectedUrl, expectedOptions);
    });

    test('removeProperties', async () => {
        const expectedUrl = client.getDavUrl(spacesPath('d1', '/file.txt'));
        const expectedOptions = {
            method: 'PROPPATCH',
            headers: {...client.getRequestHeaders('proppatch'), 'Content-Type': 'application/xml'},
            body:
                `<?xml version="1.0"?><d:propertyupdate xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns">` +
                `<d:remove><d:prop><oc:foo/></d:prop></d:remove></d:propertyupdate>`,
        };
        jest.mocked(NetworkManager.fetchDavWithRefresh).mockResolvedValueOnce(davResponse(''));

        await client.removeProperties('d1', '/file.txt', ['oc:foo']);

        expect(NetworkManager.fetchDavWithRefresh).toHaveBeenCalledWith(
            client,
            expectedUrl,
            expect.any(Function),
            'https://example.com',
        );
        expect(getFirstCall(jest.mocked(NetworkManager.fetchDavWithRefresh))[2]()).toEqual(expectedOptions);
    });

    test('setProperties', async () => {
        const expectedUrl = client.getDavUrl(spacesPath('d1', '/file.txt'));
        const expectedOptions = {
            method: 'PROPPATCH',
            headers: {...client.getRequestHeaders('proppatch'), 'Content-Type': 'application/xml'},
            body:
                `<?xml version="1.0"?><d:propertyupdate xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns">` +
                `<d:set><d:prop><oc:display-name>New name</oc:display-name></d:prop></d:set></d:propertyupdate>`,
        };
        jest.mocked(NetworkManager.fetchDavWithRefresh).mockResolvedValueOnce(davResponse(''));

        await client.setProperties('d1', '/file.txt', {'display-name': 'New name'});

        expect(NetworkManager.fetchDavWithRefresh).toHaveBeenCalledWith(
            client,
            expectedUrl,
            expect.any(Function),
            'https://example.com',
        );
        expect(getFirstCall(jest.mocked(NetworkManager.fetchDavWithRefresh))[2]()).toEqual(expectedOptions);
    });

    test('uploadSource', () => {
        const upload = client.uploadSource('d1', '/file.txt');

        expect(upload.uri).toBe('https://example.com/dav/spaces/d1/file.txt');
        expect(upload.headers).toBeDefined();
    });

    test('customRequest', async () => {
        const expectedUrl = client.getDavUrl(spacesPath('d1', '/file.txt'));
        const expectedOptions = {
            method: 'POST',
            headers: {...client.getRequestHeaders('POST'), 'X-Test': '1'},
            body: 'payload',
        };
        jest.mocked(NetworkManager.fetchDavWithRefresh).mockResolvedValueOnce(davResponse('done'));

        const result = await client.customRequest('d1', '/file.txt', {
            method: 'POST',
            body: 'payload',
            headers: {'X-Test': '1'},
        });

        expect(NetworkManager.fetchDavWithRefresh).toHaveBeenCalledWith(
            client,
            expectedUrl,
            expect.any(Function),
            'https://example.com',
        );
        expect(getFirstCall(jest.mocked(NetworkManager.fetchDavWithRefresh))[2]()).toEqual(expectedOptions);
        expect(result).toBe('done');
    });

    test('archiveSource', () => {
        const archive = client.archiveSource('https://arch.example.com/arc', ['a', 'b']);

        expect(archive.uri).toBe('https://arch.example.com/arc?id=a&id=b');
        expect(archive.headers).toBeDefined();
    });

    test('source', () => {
        const src = client.source('d1', '/file.txt');

        expect(src.uri).toBe('https://example.com/dav/spaces/d1/file.txt');
        expect(src.headers).toBeDefined();
    });

    test('previewSource', () => {
        const preview = client.previewSource('d1', '/photo.jpg', {width: 100, height: 80});

        expect(preview.uri).toBe(
            `${client.getDavUrl(spacesPath('d1', '/photo.jpg'))}?scalingup=0&preview=1&a=1&x=100&y=80`,
        );
        expect(preview.headers).toBeDefined();
    });

    test('hlsSource', () => {
        const hls = client.hlsSource('d1', '/video.mp4');

        expect(hls.uri).toBe(`${client.getDavUrl(spacesPath('d1', '/video.mp4'))}?hls=master.m3u8`);
        expect(hls.headers).toBeDefined();
    });

    it('should keep spacesPath joining drive and path for webdav sources', () => {
        expect(spacesPath('drive1', '/folder')).toBe('/spaces/drive1/folder');
    });
});
