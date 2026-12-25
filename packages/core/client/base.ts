import ClientTracking from '@plaatfm/core/client/tracking';
import type {RawClientResponse} from '@plaatfm/core/client/raw_response';
import ClientError from '@plaatfm/core/client/error';
import {isErrorWithStatusCode} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

import type {APIClientInterface} from '@plaatfm/core/client/network_client';
import type {ClientOptions} from '@plaatfm/core/client/client_types';

export default class ClientBase extends ClientTracking {
    urlVersion = '/api/v4';

    // OpenCloud access tokens live ~5 minutes. The refresher is wired by
    // NetworkManager (`refreshServerToken`, single-flight + rotation-safe);
    // both transports below (REST `doFetchWithTracking`, overridden in
    // rest/index.ts, and DAV `fetchDavWithRefresh`) share it: on a 401,
    // refresh once and retry the same request with the new token. DAV needs
    // the same path because `fetchDav` bypasses `doFetchWithTracking` —
    // without it, a folder listing after token expiry fails instead of
    // renewing the session (specs/10.4).
    protected tokenRefresher: (() => Promise<string>) | null = null;
    protected authFailureHandler: ((error: unknown) => void) | null = null;

    /** The unlocked vault's root, which marks the resources it parses as `isInVault`. Set by the host. */
    vaultRoot: string | null = null;
    setVaultRoot = (root: string | null) => {
        this.vaultRoot = root;
    };

    setTokenRefresher(refresher: (() => Promise<string>) | null) {
        this.tokenRefresher = refresher;
    }

    setAuthFailureHandler(handler: ((error: unknown) => void) | null) {
        this.authFailureHandler = handler;
    }

    private toClientEndpoint(url: string) {
        const base = this.getBaseUrl().replace(/\/+$/, '');
        return url.startsWith(`${base}/`) ? url.slice(base.length) : url;
    }

    /**
     * WebDAV extension method request (PROPFIND/MKCOL/MOVE/...) via the native
     * network client, with the shared 401 refresh-retry. `makeInit` is a factory
     * (not a fixed init) so the retry rebuilds headers from the client's current
     * token via `getRequestHeaders` instead of replaying the stale Authorization
     * header that just failed.
     */
    async fetchDavWithRefresh(url: string, makeInit: () => RequestInit, baseUrl = ''): Promise<RawClientResponse> {
        const doRequest = async () => {
            const init = makeInit();
            const method = (init.method || 'GET').toUpperCase();
            const endpoint = this.toClientEndpoint(url);
            const client: any = this.apiClient as any;
            const hasRequest = typeof client.request === 'function';
            logDebug('fetchDavWithRefresh: requesting', method, endpoint, 'hasRequest', hasRequest);
            let response: any;
            if (hasRequest) {
                response = await client.request(endpoint, method, {
                    headers: (init.headers as Record<string, string>) || undefined,
                    body: init.body as any,
                });
            } else {
                // Fallback for installed native clients without generic request().
                response = await new Promise((resolve, reject) => {
                    const xhr = new XMLHttpRequest();
                    xhr.open(method, url);
                    const headers = (init.headers as Record<string, string>) || {};
                    for (const [k, v] of Object.entries(headers)) xhr.setRequestHeader(k, String(v));
                    xhr.onload = () => {
                        const raw = xhr.responseText;
                        let data: any = raw;
                        try { data = JSON.parse(raw); } catch {}
                        const respHeaders: Record<string, string> = {};
                        const headerStr = xhr.getAllResponseHeaders?.() || '';
                        headerStr.trim().split(/[\r\n]+/).forEach((line) => {
                            const idx = line.indexOf(': ');
                            if (idx > 0) respHeaders[line.slice(0, idx).toLowerCase()] = line.slice(idx + 2);
                        });
                        resolve({ok: xhr.status >= 200 && xhr.status < 300, code: xhr.status, headers: respHeaders, data});
                    };
                    xhr.onerror = () => reject(new Error('Network request failed'));
                    xhr.send((init.body as any) ?? null);
                });
            }
            logDebug('fetchDavWithRefresh: response', method, response.code, endpoint);
            if (!response.ok) {
                const body = response.data as {message?: string} | undefined;
                throw new ClientError(baseUrl || this.getBaseUrl(), {
                    message: body?.message || `Response with status code ${response.code}`,
                    status_code: response.code,
                    url,
                    headers: response.headers,
                });
            }
            return {
                ok: response.ok,
                code: response.code,
                headers: (response.headers || {}) as Record<string, string>,
                data: response.data,
            } as RawClientResponse;
        };

        try {
            return await doRequest();
        } catch (error) {
            logDebug('fetchDavWithRefresh: caught error', url, isErrorWithStatusCode(error) ? (error as any).status_code : error);
            if (this.tokenRefresher && isErrorWithStatusCode(error) && error.status_code === 401) {
                let token: string;
                try {
                    token = await this.tokenRefresher();
                } catch (refreshError) {
                    logDebug('fetchDavWithRefresh: token refresh failed', url, refreshError);
                    this.authFailureHandler?.(refreshError);
                    throw error;
                }
                if (token) {
                    this.setClientCredentials(token);
                    logDebug('fetchDavWithRefresh: retrying after refresh', url);
                    return await doRequest();
                }
            }
            throw error;
        }
    }

    constructor(apiClient: APIClientInterface, _serverUrl?: string, bearerToken?: string, csrfToken?: string) {
        super(apiClient);

        if (bearerToken) {
            this.setClientCredentials(bearerToken);
        }
        if (csrfToken) {
            this.setCSRFToken(csrfToken);
        }
    }

    invalidate() {
        if (this.apiClient) {
            this.apiClient.invalidate();
        }
    }

    getBaseRoute() {
        return this.getBaseUrl();
    }

    getUsersRoute() {
        return `${this.urlVersion}/users`;
    }

    getUserRoute(userId: string) {
        return `${this.getUsersRoute()}/${userId}`;
    }

    getBaseUrl() {
        return this.apiClient.baseUrl || '';
    }

    encodePath(path: string) {
        return path.split('/').map(encodeURIComponent).join('/');
    }

    joinPath(...parts: (string | undefined)[]) {
        return (
            '/' +
            parts
                .filter(Boolean)
                .join('/')
                .replace(/\/+/g, '/')
                .replace(/^\/|\/$/g, '')
        );
    }

    getDavUrl(path: string) {
        return `${this.getBaseUrl()}/dav${this.encodePath(path)}`;
    }

    getGraphUrl(path: string) {
        return `${this.getBaseUrl()}/graph${path}`;
    }

    getOcsUrl(path: string) {
        return `${this.getBaseUrl()}/ocs${path}`;
    }

    getSettingsUrl(path: string) {
        return `${this.getBaseUrl()}/api/v0/settings/${path}`;
    }

    doFetch = async (url: string, options: ClientOptions, returnDataOnly = true) => {
        return this.doFetchWithTracking(url, options, returnDataOnly);
    };

    get = async <T = unknown>(url: string, options: Omit<ClientOptions, 'method'> = {}) => {
        return this.doFetch(url, {...options, method: 'get'}) as Promise<T>;
    };

    post = async <T = unknown>(url: string, options: Omit<ClientOptions, 'method'> = {}) => {
        return this.doFetch(url, {...options, method: 'post'}) as Promise<T>;
    };

    put = async <T = unknown>(url: string, options: Omit<ClientOptions, 'method'> = {}) => {
        return this.doFetch(url, {...options, method: 'put'}) as Promise<T>;
    };

    patch = async <T = unknown>(url: string, options: Omit<ClientOptions, 'method'> = {}) => {
        return this.doFetch(url, {...options, method: 'patch'}) as Promise<T>;
    };

    delete = async <T = unknown>(url: string, options: Omit<ClientOptions, 'method'> = {}) => {
        return this.doFetch(url, {...options, method: 'delete'}) as Promise<T>;
    };

    /**
     * A public JSON document, fetched bare. Deliberately not `get`: that sends
     * an Authorization header, which makes a cross-origin request preflighted,
     * and the OPTIONS carries no credentials -- so a server whose token
     * middleware refuses it surfaces as a CORS error. For documents with no user
     * data in them, such as an app's manifest.
     */
    getPublicJson = async <T = unknown>(url: string): Promise<T> => {
        const response = await this.apiClient.get(url, {headers: {accept: 'application/json'}});
        if (!response.ok) {
            throw new Error(`${response.code} ${url}`);
        }
        return response.data as T;
    };
}
