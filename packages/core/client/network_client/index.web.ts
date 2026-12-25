// Web implementation of the parts of `@mattermost/react-native-network-client`
// the app uses, on top of `fetch`. Same shape and semantics as the package's JS
// layer (clients cached per URL), so the managers that call it don't branch on
// platform.
//
// Things a browser can't do and are therefore absent here:
//  - client certificates (P12), cert pinning, retry policies;
//  - file-path based upload/download (native file system paths).
import type {
    APIClientConfiguration,
    APIClientErrorEventHandler,
    APIClientInterface,
    ClientHeaders,
    ClientResponse,
    ProgressPromise,
    RequestOptions,
    SessionAttributeField,
} from '@mattermost/react-native-network-client';
import type {EmitterSubscription} from 'react-native';

// Types are platform-identical; re-exported here so app code imports the
// network-client surface from plaat.fm's wrapper, not the package directly
// (mirrors index.ts).
export type {
    APIClientConfiguration,
    APIClientErrorEvent,
    APIClientErrorEventHandler,
    APIClientInterface,
    ClientHeaders,
    ClientResponse,
    ClientResponseMetrics,
    ProgressPromise,
    RequestOptions,
    UploadRequestOptions,
} from '@mattermost/react-native-network-client';

// Session attributes have no web implementation. These must NOT be re-exported
// from the package: importing it loads NativeApiClient, which calls
// TurboModuleRegistry.get("ApiClient") at module scope and crashes the bundle
// on load in a browser (TurboModuleRegistry is undefined on web). They are
// no-ops here so the wrapper stays the single import surface on both platforms.
export const removeSessionAttributesField = (_serverUrl: string, _name: string): void => undefined;
export const removeSessionAttributesServer = (_serverUrl: string): void => undefined;
export const setSessionAttributesEnabled = (_serverUrl: string, _enabled: boolean): void => undefined;
export const setSessionAttributesManifest = (_serverUrl: string, _manifest: SessionAttributeField[]): void => undefined;
export const setSessionAttributesStableValues = (_values: Record<string, string>): void => undefined;
export const upsertSessionAttributesField = (_serverUrl: string, _field: SessionAttributeField): void => undefined;

// Values mirror the package's enums so they compare equal across platforms.
export enum RetryTypes {
    EXPONENTIAL_RETRY = 'exponential',
    LINEAR_RETRY = 'linear',
}

const removeTrailingSlashes = (url: string) => url.replace(/\/+$/, '');

const isValidURL = (url: string, protocols: string[]) => {
    try {
        const parsed = new URL(url);
        return protocols.includes(parsed.protocol.replace(/:$/, '')) && Boolean(parsed.host);
    } catch {
        return false;
    }
};

const unsupported = (what: string): ProgressPromise<ClientResponse> => {
    return Promise.reject(new Error(`${what} is not supported on web`));
};

// ---------------------------------------------------------------- API client

const API_CLIENTS: Record<string, WebAPIClient> = {};

class WebAPIClient implements APIClientInterface {
    baseUrl: string;
    config: APIClientConfiguration;
    onClientErrorSubscription?: EmitterSubscription;
    private headers: ClientHeaders;

    constructor(baseUrl: string, config: APIClientConfiguration = {}) {
        this.baseUrl = removeTrailingSlashes(baseUrl);
        this.config = config;
        this.headers = {...config.headers};
    }

    // Browsers surface TLS/cert failures as opaque network errors, so there is
    // nothing to report through this channel.
    onClientError = (_callback: APIClientErrorEventHandler) => undefined;

    getHeaders = async () => ({...this.headers});

    addHeaders = async (headers: ClientHeaders) => {
        this.headers = {...this.headers, ...headers};
    };

    importClientP12 = async (_path: string, _password?: string) => {
        throw new Error('Client certificates are not supported on web');
    };

    invalidate = async () => {
        delete API_CLIENTS[this.baseUrl];
    };

    head = (endpoint: string, options?: RequestOptions) => this.doRequest('HEAD', endpoint, options);
    get = (endpoint: string, options?: RequestOptions) => this.doRequest('GET', endpoint, options);
    put = (endpoint: string, options?: RequestOptions) => this.doRequest('PUT', endpoint, options);
    post = (endpoint: string, options?: RequestOptions) => this.doRequest('POST', endpoint, options);
    patch = (endpoint: string, options?: RequestOptions) => this.doRequest('PATCH', endpoint, options);
    delete = (endpoint: string, options?: RequestOptions) => this.doRequest('DELETE', endpoint, options);
    // Generic request for non-standard methods (e.g. WebDAV PROPFIND/REPORT/MKCOL/MOVE).
    // Signature matches the native network client: (endpoint, method, options).
    request = (endpoint: string, method: string, options?: RequestOptions) => this.doRequest(method, endpoint, options);

    upload = (_endpoint: string, _fileUrl: string) => unsupported('APIClient.upload');
    download = (_endpoint: string, _filePath: string) => unsupported('APIClient.download');

    private doRequest = async (
        method: string,
        endpoint: string,
        options: RequestOptions = {},
    ): Promise<ClientResponse> => {
        const url = /^https?:\/\//.test(endpoint) ? endpoint : `${this.baseUrl}${endpoint}`;
        const headers: ClientHeaders = {...this.headers, ...options.headers};

        let body: BodyInit | undefined;
        if (options.body !== undefined) {
            if (typeof options.body === 'string' || options.body instanceof FormData) {
                // Pass through untouched; fetch sets the multipart boundary
                // (and content-type) itself for FormData bodies.
                body = options.body as BodyInit;
            } else {
                body = JSON.stringify(options.body);
                if (!Object.keys(headers).some((h) => h.toLowerCase() === 'content-type')) {
                    headers['Content-Type'] = 'application/json';
                }
            }
        }

        const controller = options.timeoutInterval ? new AbortController() : undefined;
        const timer = controller ? setTimeout(() => controller.abort(), options.timeoutInterval) : undefined;

        try {
            const response = await fetch(url, {
                method,
                headers,
                body,
                credentials: 'include',
                signal: controller?.signal,
            });
            const responseHeaders: ClientHeaders = {};
            response.headers.forEach((value, key) => {
                responseHeaders[key] = value;
            });

            // Same behaviour as the native request adapter: a bearer token in
            // the configured response header becomes the client's auth header.
            const tokenHeader = this.config.requestAdapterConfiguration?.bearerAuthTokenResponseHeader;
            const token = tokenHeader ? response.headers.get(tokenHeader) : null;
            if (token) {
                this.headers.Authorization = `Bearer ${token}`;
            }

            const raw = method === 'HEAD' ? undefined : await response.text().catch(() => undefined);
            let data: unknown = raw;
            if (raw) {
                // Same as the native adapters: JSON when it parses, the text
                // body otherwise (DAV XML, plain text).
                try {
                    data = JSON.parse(raw);
                } catch {
                    // keep the text
                }
            }
            return {
                ok: response.ok,
                code: response.status,
                headers: responseHeaders,
                data: data as Record<string, unknown> | undefined,
                redirectUrls: response.redirected ? [response.url] : undefined,
            };
        } finally {
            clearTimeout(timer);
        }
    };
}

export async function getOrCreateAPIClient(
    baseUrl: string,
    config: APIClientConfiguration = {},
    clientErrorEventHandler?: APIClientErrorEventHandler,
): Promise<{client: APIClientInterface; created: boolean}> {
    if (!isValidURL(baseUrl, ['http', 'https'])) {
        throw new Error(`"${baseUrl}" is not a valid API base URL`);
    }

    let created = false;
    let client = API_CLIENTS[baseUrl];
    if (!client) {
        created = true;
        client = new WebAPIClient(baseUrl, config);
        if (clientErrorEventHandler) {
            client.onClientError(clientErrorEventHandler);
        }
        API_CLIENTS[baseUrl] = client;
    }

    return {client, created};
}
