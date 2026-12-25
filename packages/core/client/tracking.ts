import {inject, trace} from '@plaatfm/core/lib/traces';

import * as ClientConstants from '@plaatfm/core/client/constants';
import ClientError from '@plaatfm/core/client/error';
import {setServerCredentials} from '@plaatfm/core/utils/credentials';
import {getFullErrorMessage, isErrorWithStatusCode} from '@plaatfm/core/utils/errors';
import {logDebug, logError} from '@plaatfm/core/utils/log';
import {cleanUrlForLogging} from '@plaatfm/core/utils/url';

import type {APIClientInterface, ClientResponse} from '@plaatfm/core/client/network_client';
import type {ClientHeaders, ClientOptions, RequestOptions} from '@plaatfm/core/client/client_types';

const tracePath = (url: string) => {
    try {
        return cleanUrlForLogging('', new URL(url, 'http://x').pathname);
    } catch {
        return cleanUrlForLogging('', url);
    }
};

// Mattermost's native API client concatenates its base URL and endpoint.
// Our route helpers also produce absolute URLs for raw transports, so strip
// the base URL before handing a same-server request to the native client.
const toClientEndpoint = (baseUrl: string, url: string) => {
    const base = baseUrl.replace(/\/+$/, '');
    return url.startsWith(`${base}/`) ? url.slice(base.length) : url;
};

export default class ClientTracking {
    apiClient: APIClientInterface;
    csrfToken = '';
    requestHeaders: {[x: string]: string} = {};
    serverVersion = '';
    urlVersion = '';
    enableLogging = false;

    constructor(apiClient: APIClientInterface) {
        this.apiClient = apiClient;
    }

    setClientCredentials(bearerToken: string) {
        if (bearerToken) {
            this.requestHeaders[ClientConstants.HEADER_AUTH] = `${ClientConstants.HEADER_BEARER} ${bearerToken}`;
        }

        if (bearerToken) {
            setServerCredentials(this.apiClient.baseUrl, bearerToken).catch((e) => {
                console.warn('ClientTracking.setClientCredentials: persist failed', e);
            });
        }
    }

    clearClientCredentials() {
        delete this.requestHeaders[ClientConstants.HEADER_AUTH];
    }

    setCSRFToken(csrfToken: string) {
        this.csrfToken = csrfToken;
    }

    getBaseRoute() {
        return this.apiClient.baseUrl || '';
    }

    getRequestHeaders(requestMethod: string) {
        const headers: ClientHeaders = {...this.requestHeaders};
        headers[ClientConstants.HEADER_ACCEPT] = 'application/json';

        // Without this OpenCloud answers a 401 with `WWW-Authenticate: Basic`, and
        // the browser opens its own login dialog. NetworkManager sets it for the
        // network client; the raw transports (DAV, SSE, sources, uploads) only get
        // the headers built here.
        headers[ClientConstants.HEADER_REQUESTED_WITH] = 'XMLHttpRequest';
        if (this.csrfToken && requestMethod.toLowerCase() !== 'get') {
            headers[ClientConstants.HEADER_X_CSRF_TOKEN] = this.csrfToken;
        }
        return headers;
    }

    buildRequestOptions(options: ClientOptions): RequestOptions {
        const requestOptions: RequestOptions = {
            body: options.body,
            headers: inject(this.getRequestHeaders(options.method?.toLowerCase() || 'get') as Record<string, string>),
        };
        if (options.noRetry) {
            requestOptions.retryPolicyConfiguration = {retryLimit: 0};
        }
        if (options.timeoutInterval) {
            requestOptions.timeoutInterval = options.timeoutInterval;
        }
        if (options.headers) {
            requestOptions.headers = {...requestOptions.headers, ...options.headers};
        }
        return requestOptions;
    }

    private requestFor(method: string) {
        switch (method) {
            case 'get':
                return this.apiClient.get;
            case 'put':
                return this.apiClient.put;
            case 'post':
                return this.apiClient.post;
            case 'patch':
                return this.apiClient.patch;
            case 'delete':
                return this.apiClient.delete;
            case 'head':
                return this.apiClient.head;
            default:
                return undefined;
        }
    }

    async doFetchWithTracking(url: string, options: ClientOptions, returnDataOnly = true) {
        const method = (options.method || 'get').toLowerCase();
        const requestOptions = this.buildRequestOptions(options);

        return trace(
            `http.${method.toUpperCase()}`,
            {'http.method': method.toUpperCase(), 'url.path': tracePath(url)},
            async (span) => {
                const request = this.requestFor(method);
                if (!request) {
                    throw new ClientError(this.apiClient.baseUrl, {
                        message: 'Invalid request method',
                        url,
                    });
                }

                // A 401 alone is not an error: OpenCloud access tokens expire
                // every few minutes and the REST/DAV layers refresh + retry
                // once. Log it at debug here; the layer that gives up logs the
                // final failure as an error. Everything else stays an error.
                const logFailure = (status_code: number | undefined, ...rest: unknown[]) =>
                    status_code === 401
                        ? logDebug('doFetchWithTracking: request failed', ...rest)
                        : logError('doFetchWithTracking: request failed', ...rest);

                let response: ClientResponse;
                try {
                    response = await request!(toClientEndpoint(this.apiClient.baseUrl, url), requestOptions);
                } catch (error) {
                    const response_error = error as ClientError;
                    const status_code = isErrorWithStatusCode(error) ? error.status_code : undefined;
                    logFailure(status_code, 'method', method, 'status_code', status_code, 'url', cleanUrlForLogging(this.apiClient.baseUrl, url), 'full_url', url, 'baseUrl', this.apiClient.baseUrl, 'error', getFullErrorMessage(error));
                    throw new ClientError(this.apiClient.baseUrl, {
                        message: 'Received invalid response from the server.',
                        url,
                        details: response_error,
                        headers: response_error.headers ? response_error.headers : undefined,
                        status_code,
                    });
                }

                span.set('http.status_code', response.code);

                const headers: ClientHeaders = response.headers || {};
                const bearerToken =
                    headers[ClientConstants.HEADER_TOKEN] || headers[ClientConstants.HEADER_TOKEN.toLowerCase()];
                if (bearerToken) {
                    this.setClientCredentials(bearerToken);
                }

                if (response.ok) {
                    return returnDataOnly ? response.data : response;
                }

                const error = new ClientError(this.apiClient.baseUrl, {
                    message: (response.data?.message as string) || `Response with status code ${response.code}`,
                    server_error_id: response.data?.id as string,
                    status_code: response.code,
                    url,
                    headers,
                });
                logFailure(response.code, 'method', method, 'status_code', response.code, 'url', cleanUrlForLogging(this.apiClient.baseUrl, url), 'full_url', url, 'baseUrl', this.apiClient.baseUrl);
                throw error;
            },
        );
    }
}
