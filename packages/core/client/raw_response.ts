// Raw-body reads the network client cannot represent.
//
// `APIClientInterface` resolves responses to JSON (or text), so binary bodies
// (space icons, motion photos, epub contents) would be corrupted if they went
// through it. These are the same kind of out-of-client fetch as the `source()`
// URIs below: the caller supplies the request headers from the client, and the
// bytes are consumed directly. Keep this module the only raw transport in
// `src/api/` besides SSE and public-link URLs.
//
// WebDAV extension methods (PROPFIND, MKCOL, MOVE, COPY, LOCK, REPORT, ...)
// are the other thing the network client cannot represent: `APIClientInterface`
// only exposes get/head/post/put/patch/delete, exactly as in mattermost-mobile's
// `requestFor` switch. They go through `fetchDav` below instead — via
// `ClientBase.fetchDavWithRefresh`, which adds the 401 refresh-retry this raw
// transport would otherwise bypass.
import ClientError from '@plaatfm/core/client/error';

export type RawClientResponse = {
    ok: boolean;
    code: number;
    headers: Record<string, string>;
    data?: unknown;
};

export async function fetchRaw(url: string, init?: RequestInit): Promise<Response> {
    return fetch(url, init);
}

/**
 * `fetchRaw` shaped like the `ClientResponse` the network client returns:
 * headers as a plain object, JSON when the body parses, text otherwise.
 */
export async function fetchRawResponse(url: string, init: RequestInit = {}): Promise<RawClientResponse> {
    const response = await fetch(url, init);
    const headers: Record<string, string> = {};
    response.headers.forEach((value, key) => {
        headers[key] = value;
    });

    const raw = init.method?.toUpperCase() === 'HEAD' ? undefined : await response.text().catch(() => undefined);
    let data: unknown = raw;
    if (raw) {
        try {
            data = JSON.parse(raw);
        } catch {
            // Not JSON (DAV XML, plain text): keep the text.
        }
    }

    return {ok: response.ok, code: response.status, headers, data};
}

/**
 * Raw request for a WebDAV extension method, throwing the same `ClientError`
 * the network-client path would for a non-ok response.
 */
export async function fetchDav(url: string, init: RequestInit, baseUrl = ''): Promise<RawClientResponse> {
    const response = await fetchRawResponse(url, {credentials: 'include', ...init});
    if (!response.ok) {
        const body = response.data as {message?: string} | undefined;
        throw new ClientError(baseUrl, {
            message: body?.message || `Response with status code ${response.code}`,
            status_code: response.code,
            url,
            headers: response.headers,
        });
    }
    return response;
}
