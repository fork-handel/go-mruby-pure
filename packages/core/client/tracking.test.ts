const mockTraceAttributes = jest.fn();
jest.mock('@plaatfm/core/lib/traces', () => ({
    inject: (headers: Record<string, string>) => headers,
    trace: async (_name: string, attrs: any, fn: any) => {
        mockTraceAttributes(attrs);
        return fn({set: jest.fn()});
    },
}));

import * as ClientConstants from '@plaatfm/core/client/constants';
import ClientError from '@plaatfm/core/client/error';
import ClientTracking from '@plaatfm/core/client/tracking';

import TestHelper from '@test/test_helper';

import type {ClientResponse} from '@plaatfm/core/client/network_client';

const response = (overrides: Partial<ClientResponse> = {}): ClientResponse => ({
    ok: true,
    code: 200,
    headers: {},
    data: {},
    ...overrides,
});

describe('ClientTracking', () => {
    const apiClientMock = TestHelper.createMockApiClient();

    let client: ClientTracking;

    beforeEach(() => {
        client = new ClientTracking(apiClientMock);
        jest.clearAllMocks();
    });

    it('should set bearer token', () => {
        client.setClientCredentials('testToken');
        expect(client.requestHeaders[ClientConstants.HEADER_AUTH]).toBe(`${ClientConstants.HEADER_BEARER} testToken`);
    });

    it('should set CSRF token', () => {
        client.setCSRFToken('csrfToken');
        expect(client.csrfToken).toBe('csrfToken');
    });

    it('should get request headers', () => {
        client.setCSRFToken('csrfToken');
        client.setClientCredentials('testToken');
        const headers = client.getRequestHeaders('POST');
        // Without it the server's 401 makes the browser ask for a password.
        expect(headers['X-Requested-With']).toBe('XMLHttpRequest');
        expect(headers[ClientConstants.HEADER_AUTH]).toBe(`${ClientConstants.HEADER_BEARER} testToken`);
        expect(headers[ClientConstants.HEADER_ACCEPT]).toBe('application/json');
        expect(headers[ClientConstants.HEADER_X_CSRF_TOKEN]).toBe('csrfToken');
    });

    it('should build request options', () => {
        const options = {
            body: {key: 'value'},
            method: 'POST',
            noRetry: true,
            timeoutInterval: 5000,
            headers: {custom: 'header'},
        };
        const result = client.buildRequestOptions(options as any);
        expect(result.headers?.custom).toBe('header');
        expect(result.retryPolicyConfiguration?.retryLimit).toBe(0);
        expect(result.timeoutInterval).toBe(5000);
    });

    it('should send through the network client and return response data', async () => {
        jest.mocked(apiClientMock.get).mockResolvedValue(response({data: {success: true}}));

        const result = await client.doFetchWithTracking('https://example.com/api', {method: 'GET'} as any);
        expect(apiClientMock.get).toHaveBeenCalledWith(
            '/api',
            expect.objectContaining({headers: expect.any(Object)}),
        );
        expect(result).toEqual({success: true});
    });

    it('passes a relative endpoint to the native client for an absolute same-server route', async () => {
        jest.mocked(apiClientMock.get).mockResolvedValue(response());

        await client.doFetchWithTracking('https://example.com/graph/v1.0/me', {method: 'GET'});

        expect(apiClientMock.get).toHaveBeenCalledWith('/graph/v1.0/me', expect.any(Object));
    });

    it('should return undefined for a no-content response instead of an empty object', async () => {
        jest.mocked(apiClientMock.patch).mockResolvedValue(response({code: 204, data: undefined}));

        const result = await client.doFetchWithTracking('https://example.com/api', {method: 'PATCH'} as any);
        expect(result).toBeUndefined();
    });

    it('should return the whole response when data-only is off', async () => {
        const full = response({data: {value: 1}});
        jest.mocked(apiClientMock.get).mockResolvedValue(full);

        const result = await client.doFetchWithTracking('https://example.com/api', {method: 'GET'} as any, false);
        expect(result).toEqual(full);
    });

    it("should use the method's network client request", async () => {
        jest.mocked(apiClientMock.post).mockResolvedValue(response());

        await client.doFetchWithTracking('https://example.com/api', {method: 'POST'} as any);
        expect(apiClientMock.post).toHaveBeenCalled();
        expect(apiClientMock.get).not.toHaveBeenCalled();
    });

    it('should reject an unsupported method', async () => {
        await expect(
            client.doFetchWithTracking('https://example.com/api', {method: 'OPTIONS'} as any),
        ).rejects.toBeInstanceOf(ClientError);
    });

    it('should handle non-ok response with error details', async () => {
        jest.mocked(apiClientMock.get).mockResolvedValue(
            response({ok: false, code: 400, data: {message: 'Custom error message', id: 'error_id_123'}}),
        );

        try {
            await client.doFetchWithTracking('https://example.com/api', {method: 'GET'} as any);
            fail('Expected error');
        } catch (error: unknown) {
            expect(error).toBeInstanceOf(ClientError);
            const clientError = error as ClientError;
            expect(clientError.message).toBe('Custom error message');
            expect(clientError.server_error_id).toBe('error_id_123');
            expect(clientError.status_code).toBe(400);
        }
    });

    it('should handle non-ok response without error details', async () => {
        jest.mocked(apiClientMock.get).mockResolvedValue(response({ok: false, code: 500, data: {}}));

        try {
            await client.doFetchWithTracking('https://example.com/api', {method: 'GET'} as any);
            fail('Expected error');
        } catch (error: unknown) {
            const clientError = error as ClientError;
            expect(clientError.message).toBe('Response with status code 500');
            expect(clientError.status_code).toBe(500);
        }
    });

    it('should adopt a bearer token returned in the response headers', async () => {
        jest.mocked(apiClientMock.get).mockResolvedValue(
            response({headers: {[ClientConstants.HEADER_TOKEN]: 'server-token'}}),
        );

        await client.doFetchWithTracking('https://example.com/api', {method: 'GET'} as any);
        expect(client.requestHeaders[ClientConstants.HEADER_AUTH]).toBe(
            `${ClientConstants.HEADER_BEARER} server-token`,
        );
    });

    it('should keep ids, file names and queries out of traces and error stacks', async () => {
        const url = 'https://example.com/dav/spaces/d1/Private/salary.pdf?token=abc';
        const traceApiClient = TestHelper.createMockApiClient();
        jest.mocked(traceApiClient.get).mockResolvedValue(response({ok: false, code: 404}));
        const client = new ClientTracking(traceApiClient);

        const error = await client.doFetchWithTracking(url, {method: 'get'}).catch((e: Error) => e);

        expect(mockTraceAttributes).toHaveBeenCalledWith({
            'http.method': 'GET',
            'url.path': '/dav/spaces/<filtered>/<filtered>/<filtered>',
        });
        expect(error).toBeInstanceOf(ClientError);
        expect((error as Error).stack).not.toMatch(/d1|Private|salary|abc/);
    });
});
