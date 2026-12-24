import {parse, PROPS, toResource, type Resource} from '@plaatfm/core/client/rest/webdav';
import {encode as btoa} from 'base-64';
import {cleanUrlForLogging} from '@plaatfm/core/utils/url';
import {getOrCreateAPIClient} from '@plaatfm/core/client/network_client';

export type LinkSignature = {signature: string; expiration: string} | undefined;
async function requestAny(serverUrl: string, endpoint: string, method: string, options: any) {
    const {client} = await getOrCreateAPIClient(serverUrl);
    const c: any = client as any;
    if (typeof c.request === 'function') return c.request(endpoint, method, options);
    const m = method.toLowerCase();
    if (typeof c[m] === 'function') return c[m](endpoint, options);
    return await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const url = endpoint.startsWith('http') ? endpoint : `${serverUrl}${endpoint}`;
        xhr.open(method.toUpperCase(), url);
        const headers = (options?.headers || {}) as Record<string,string>;
        for (const [k,v] of Object.entries(headers)) xhr.setRequestHeader(k, String(v));
        xhr.onload = () => {
            const raw = xhr.responseText;
            let data: any = raw;
            try { data = JSON.parse(raw); } catch {}
            resolve({ok: xhr.status >= 200 && xhr.status < 300, code: xhr.status, headers: {}, data});
        };
        xhr.onerror = () => reject(new Error('Network request failed'));
        xhr.send((options?.body as any) ?? null);
    });
}


/**
 * Public and OCM links address their own DAV trees, not `/spaces/<driveId>` —
 * see helpers/publicLink: `/public-files/<token>` and `/ocm/<token>`.
 * A token is the credential, so these calls work signed out. Password-protected
 * links additionally use HTTP Basic auth with the fixed user `public`, exactly
 * as opencloud-web does (`web-pkg/src/services/client/auth.ts`).
 */
export type LinkKind = 'public-link' | 'ocm';

/** Stops the server's 401 from opening the browser's own login dialog. */
const REQUESTED_WITH = {'X-Requested-With': 'XMLHttpRequest'};

function encodePath(path: string) {
    return path.split('/').map(encodeURIComponent).join('/');
}

function joinPath(...parts: (string | undefined)[]) {
    return (
        '/' +
        parts
            .filter(Boolean)
            .join('/')
            .replace(/\/+/g, '/')
            .replace(/^\/|\/$/g, '')
    );
}

function davUrl(serverUrl: string, path: string) {
    return `${serverUrl}/dav${encodePath(path)}`;
}

/** Basic auth for a password-protected link; empty for an open link. */
export function linkAuthHeaders(password?: string): Record<string, string> {
    if (!password) {
        return {};
    }
    return {Authorization: `Basic ${btoa(`public:${password}`)}`};
}

export const linkPath = (kind: LinkKind, token: string, path = '/') =>
    joinPath(kind === 'ocm' ? 'ocm' : 'public-files', token, path);

export async function listLink(
    serverUrl: string,
    kind: LinkKind,
    token: string,
    path = '/',
    {depth = 1, password}: {depth?: number; password?: string} = {},
) {
    const prefix = linkPath(kind, token, path);
    const res = await requestAny(serverUrl, encodePath(prefix).startsWith('/') ? `/dav${encodePath(prefix)}` : `/dav/${encodePath(prefix)}`, 'PROPFIND', {
        headers: {
            Depth: String(depth),
            'Content-Type': 'application/xml',
            ...REQUESTED_WITH,
            ...linkAuthHeaders(password),
        },
        body: `<?xml version="1.0"?><d:propfind xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns"><d:prop>${PROPS}</d:prop></d:propfind>`,
    });
    if (!res.ok) {
        const err = new Error(`${res.code} ${cleanUrlForLogging(serverUrl, davUrl(serverUrl, prefix))}`) as Error & {
            status?: number;
            status_code?: number;
        };
        err.status = res.code;
        err.status_code = res.code;
        throw err;
    }

    const [self, ...children] = parse(String(res.data ?? ''), prefix).map((entry) => toResource(entry));
    return {self, children};
}

/**
 * Short-lived server signature for a password-protected public link, so a
 * plain GET (an `<a download>`, an archive) authenticates without an
 * Authorization header. opencloud-web: `getPublicLinkSignature.ts`.
 */
export async function getLinkSignature(
    serverUrl: string,
    kind: LinkKind,
    token: string,
    password?: string,
): Promise<LinkSignature> {
    const prefix = linkPath(kind, token, '/');
    const res = await requestAny(serverUrl, `/dav${encodePath(prefix)}`, 'PROPFIND', {
        headers: {
            Depth: '0',
            'Content-Type': 'application/xml',
            ...REQUESTED_WITH,
            ...linkAuthHeaders(password),
        },
        body:
            `<?xml version="1.0"?><d:propfind xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns">` +
            `<d:prop><oc:signature-auth/></d:prop></d:propfind>`,
    });
    if (!res.ok) {
        const err = new Error(`${res.code} ${cleanUrlForLogging(serverUrl, davUrl(serverUrl, prefix))}`) as Error & {
            status?: number;
            status_code?: number;
        };
        err.status = res.code;
        err.status_code = res.code;
        throw err;
    }

    const [entry] = parse(String(res.data ?? ''), prefix);
    return entry?.props['signature-auth'] as LinkSignature;
}

export async function putToLink(
    serverUrl: string,
    kind: LinkKind,
    token: string,
    path: string,
    body: BodyInit,
    mime = 'application/octet-stream',
    headers: Record<string, string> = {},
) {
    const endpoint = `/dav${encodePath(linkPath(kind, token, path))}`;
    const res = await requestAny(serverUrl, endpoint, 'PUT', {
        headers: {'Content-Type': mime, ...REQUESTED_WITH, ...headers},
        body,
    });
    if (!res.ok) {
        throw new Error(`${res.code} ${cleanUrlForLogging(serverUrl, davUrl(serverUrl, linkPath(kind, token, path)))}`);
    }
    return res;
}

/** For <Image>, players and downloads, which fetch the bytes themselves. */
export function linkSource(
    serverUrl: string,
    kind: LinkKind,
    token: string,
    path: string,
    headers: Record<string, string> = {},
) {
    return {uri: davUrl(serverUrl, linkPath(kind, token, path)), headers};
}

export type {Resource};
