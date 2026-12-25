jest.mock('@plaatfm/core/lib/traces', () => ({
    inject: (headers: Record<string, string>) => headers,
    trace: async (_name: string, _attrs: any, fn: any) => fn({set: jest.fn()}),
}));

import {Client} from '@plaatfm/core/client/rest/index';
import ClientError from '@plaatfm/core/client/error';
import TestHelper from '@test/test_helper';
import {getFirstCall, getLastCall} from '@test/mock_helpers';

describe('REST Client composition', () => {
    test('composed client exposes schema-aligned mixin methods', () => {
        const client = TestHelper.createClient();
        expect(typeof client.getMe).toBe('function');
        expect(typeof client.listUsers).toBe('function');
        expect(typeof client.getDrives).toBe('function');
        expect(typeof client.getDriveItem).toBe('function');
        expect(typeof client.listPermissions).toBe('function');
        expect(typeof client.getTags).toBe('function');
        expect(typeof client.getActivities).toBe('function');
        expect(typeof client.listGroups).toBe('function');
        expect(typeof client.getApplications).toBe('function');
        expect(typeof client.ownPhotoSource).toBe('function');
        expect(typeof client.list).toBe('function');
        expect(typeof client.search).toBe('function');
        expect(typeof client.getPathForFileId).toBe('function');
        expect(typeof client.motionPhotoVideoBytes).toBe('function');
    });
});

describe('REST Client token refresh', () => {
    const unauthorized = () =>
        new ClientError('https://example.com', {
            message: 'unauthorized',
            url: 'https://example.com/api',
            status_code: 401,
        });

    test('a 401 refreshes once and retries the same request', async () => {
        const apiClient = TestHelper.createMockApiClient();
        jest.mocked(apiClient.get).mockResolvedValueOnce({
            ok: false,
            code: 401,
            headers: {},
            data: {message: 'unauthorized'},
        });
        jest.mocked(apiClient.get).mockResolvedValueOnce({ok: true, code: 200, headers: {}, data: {ok: true}});

        const client = new Client(apiClient);
        const refresher = jest.fn().mockResolvedValue('new-token');
        client.setTokenRefresher(refresher);

        await expect(client.get('https://example.com/api')).resolves.toEqual({ok: true});
        expect(refresher).toHaveBeenCalledTimes(1);
        expect(apiClient.get).toHaveBeenCalledTimes(2);
    });

    test('a rejected refresh calls the failure handler and keeps the error', async () => {
        const apiClient = TestHelper.createMockApiClient();
        jest.mocked(apiClient.get).mockResolvedValue({
            ok: false,
            code: 401,
            headers: {},
            data: {message: 'unauthorized'},
        });

        const client = new Client(apiClient);
        client.setTokenRefresher(jest.fn().mockRejectedValue(new Error('refresh rejected')));
        const onFailure = jest.fn();
        client.setAuthFailureHandler(onFailure);

        await expect(client.get('https://example.com/api')).rejects.toBeInstanceOf(ClientError);
        expect(onFailure).toHaveBeenCalledTimes(1);
        expect(apiClient.get).toHaveBeenCalledTimes(1);
    });

    test('a retry failing with a non-401 propagates its own error and does not end the session', async () => {
        // Regression (spec 10.4): the retry used to sit inside the try whose
        // catch fired the auth-failure handler, so a refreshed request that
        // then failed with e.g. 403 was misreported as a rejected refresh
        // and ended the session.
        const apiClient = TestHelper.createMockApiClient();
        jest.mocked(apiClient.get).mockResolvedValueOnce({
            ok: false,
            code: 401,
            headers: {},
            data: {message: 'unauthorized'},
        });
        jest.mocked(apiClient.get).mockResolvedValueOnce({
            ok: false,
            code: 403,
            headers: {},
            data: {message: 'forbidden'},
        });

        const client = new Client(apiClient);
        client.setTokenRefresher(jest.fn().mockResolvedValue('new-token'));
        const onFailure = jest.fn();
        client.setAuthFailureHandler(onFailure);

        await expect(client.get('https://example.com/api')).rejects.toMatchObject({status_code: 403});
        expect(onFailure).not.toHaveBeenCalled();
        expect(apiClient.get).toHaveBeenCalledTimes(2);
    });

    test('a retry still returning 401 ends the session via the access-token-rejected handler', async () => {
        const apiClient = TestHelper.createMockApiClient();
        jest.mocked(apiClient.get)
            .mockResolvedValueOnce({ok: false, code: 401, headers: {}, data: {message: 'unauthorized'}})
            .mockResolvedValueOnce({ok: false, code: 401, headers: {}, data: {message: 'still unauthorized'}});

        const client = new Client(apiClient);
        client.setTokenRefresher(jest.fn().mockResolvedValue('new-token'));
        const onFailure = jest.fn();
        const onRejected = jest.fn();
        client.setAuthFailureHandler(onFailure);
        client.setAccessTokenRejectedHandler(onRejected);

        await expect(client.get('https://example.com/api')).rejects.toMatchObject({status_code: 401});
        expect(onRejected).toHaveBeenCalledTimes(1);
        expect(onFailure).not.toHaveBeenCalled();
        expect(apiClient.get).toHaveBeenCalledTimes(2);
    });

    test('other errors do not refresh', async () => {
        const apiClient = TestHelper.createMockApiClient();
        jest.mocked(apiClient.get).mockResolvedValue({ok: false, code: 500, headers: {}, data: {message: 'boom'}});

        const client = new Client(apiClient);
        const refresher = jest.fn();
        client.setTokenRefresher(refresher);

        await expect(client.get('https://example.com/api')).rejects.toBeInstanceOf(ClientError);
        expect(refresher).not.toHaveBeenCalled();
    });
});

describe('DAV Client token refresh', () => {
    // WebDAV methods bypass doFetchWithTracking, so they share the 401
    // refresh-retry via NetworkManager.fetchDavWithRefresh:
    // a folder listing after the access token expired renews instead of
    // failing (specs/10.4).
    const emptyListing =
        '<?xml version="1.0"?>' +
        '<d:multistatus xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns">' +
        '<d:response><d:href>/remote.php/dav/spaces/drive1/</d:href>' +
        '<d:propstat><d:prop><d:resourcetype><d:collection/></d:resourcetype></d:prop>' +
        '<d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response></d:multistatus>';

    // DAV goes through the network client (apiClient.request); mock that.
    const davResponse = (status: number, body = '') => ({
        ok: status >= 200 && status < 300,
        code: status,
        headers: {},
        data: body,
    });

    const mockDavRequest = (...responses: ReturnType<typeof davResponse>[]) => {
        const request = jest.fn();
        for (const r of responses) request.mockResolvedValueOnce(r);
        return request;
    };

    afterEach(() => {
        delete (globalThis as any).fetch;
    });

    test('a PROPFIND 401 refreshes once and retries with the new token', async () => {
        const client = TestHelper.createClient('https://example.com', 'stale-token');
        const request = mockDavRequest(davResponse(401, 'unauthorized'), davResponse(207, emptyListing));
        (client.apiClient as any).request = request;
        const refresher = jest.fn().mockResolvedValue('new-token');
        client.setTokenRefresher(refresher);

        const {children} = await client.list('drive1', '/');
        expect(children).toEqual([]);
        expect(refresher).toHaveBeenCalledTimes(1);
        expect(request).toHaveBeenCalledTimes(2);
        const firstHeaders = request.mock.calls[0][2].headers as Record<string, string>;
        const retryHeaders = request.mock.calls[1][2].headers as Record<string, string>;
        expect(firstHeaders.Authorization).toContain('stale-token');
        expect(retryHeaders.Authorization).toContain('new-token');
    });

    test('a PROPFIND retry failing with a non-401 propagates its own error and does not end the session', async () => {
        const client = TestHelper.createClient('https://example.com', 'stale-token');
        (client.apiClient as any).request = mockDavRequest(davResponse(401, 'unauthorized'), davResponse(500, 'boom'));
        client.setTokenRefresher(jest.fn().mockResolvedValue('new-token'));
        const onFailure = jest.fn();
        client.setAuthFailureHandler(onFailure);

        await expect(client.list('drive1', '/')).rejects.toMatchObject({status_code: 500});
        expect(onFailure).not.toHaveBeenCalled();
    });

    test('a rejected refresh on a PROPFIND calls the failure handler and keeps the error', async () => {
        const client = TestHelper.createClient('https://example.com', 'stale-token');
        (client.apiClient as any).request = jest.fn().mockResolvedValue(davResponse(401, 'unauthorized'));
        client.setTokenRefresher(jest.fn().mockRejectedValue(new Error('refresh rejected')));
        const onFailure = jest.fn();
        client.setAuthFailureHandler(onFailure);

        await expect(client.list('drive1', '/')).rejects.toMatchObject({status_code: 401});
        expect(onFailure).toHaveBeenCalledTimes(1);
    });

    test('a raw GET 401 (getBytes) refreshes once and retries', async () => {
        const fakeResponse = (status: number) => ({
            ok: status >= 200 && status < 300,
            status,
            headers: new Map<string, string>(),
            text: async () => '',
            arrayBuffer: async () => new ArrayBuffer(0),
        });
        const fetchMock = jest.fn().mockResolvedValueOnce(fakeResponse(401)).mockResolvedValueOnce(fakeResponse(200));
        (globalThis as any).fetch = fetchMock;

        const client = TestHelper.createClient('https://example.com', 'stale-token');
        const refresher = jest.fn().mockResolvedValue('new-token');
        client.setTokenRefresher(refresher);

        const result = await client.getBytes('drive1', '/file.txt');
        expect(result.status).toBe(200);
        expect(refresher).toHaveBeenCalledTimes(1);
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });
});
