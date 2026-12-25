import ClientTracking from '@plaatfm/core/client/tracking';

import type {APIClientInterface} from '@plaatfm/core/client/network_client';
import type {ClientOptions} from '@plaatfm/core/client/client_types';

export default class ClientBase extends ClientTracking {
    urlVersion = '/api/v4';

    // OpenCloud access tokens live ~5 minutes. The refresher is wired by
    // NetworkManager (`refreshServerToken`, single-flight + rotation-safe);
    // both transports below (REST `doFetchWithTracking`, overridden in
    // rest/index.ts, and DAV `NetworkManager.fetchDavWithRefresh`) share it: on a 401,
    // refresh once and retry the same request with the new token. DAV needs
    // the same path because DAV bypasses `doFetchWithTracking` —
    // without it, a folder listing after token expiry fails instead of
    // renewing the session (specs/10.4).
    protected tokenRefresher: (() => Promise<string>) | null = null;
    protected authFailureHandler: ((error: unknown) => void) | null = null;
    protected accessTokenRejectedHandler: ((error: unknown) => void) | null = null;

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

    setAccessTokenRejectedHandler(handler: ((error: unknown) => void) | null) {
        this.accessTokenRejectedHandler = handler;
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
        const response = await fetch(url, {headers: {accept: 'application/json'}});
        if (!response.ok) {
            throw new Error(`${response.status} ${url}`);
        }
        return (await response.json()) as T;
    };
}
