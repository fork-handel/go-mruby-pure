import {parse, PROPS, toResource, type Resource} from '@plaatfm/core/client/rest/webdav';
import {encode as btoa} from 'base-64';
import {cleanUrlForLogging} from '@plaatfm/core/utils/url';

export type LinkSignature = {signature: string; expiration: string} | undefined;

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
    const res = await fetch(davUrl(serverUrl, prefix), {
        method: 'PROPFIND',
        headers: {
            Depth: String(depth),
            'Content-Type': 'application/xml',
            ...REQUESTED_WITH,
            ...linkAuthHeaders(password),
        },
        body: `<?xml version="1.0"?><d:propfind xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns"><d:prop>${PROPS}</d:prop></d:propfind>`,
    });
    if (!res.ok) {
        const err = new Error(`${res.status} ${cleanUrlForLogging(serverUrl, res.url)}`) as Error & {
            status?: number;
            status_code?: number;
        };
        err.status = res.status;
        err.status_code = res.status;
        throw err;
    }

    const [self, ...children] = parse(await res.text(), prefix).map((entry) => toResource(entry));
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
    const res = await fetch(davUrl(serverUrl, prefix), {
        method: 'PROPFIND',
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
        const err = new Error(`${res.status} ${cleanUrlForLogging(serverUrl, res.url)}`) as Error & {
            status?: number;
            status_code?: number;
        };
        err.status = res.status;
        err.status_code = res.status;
        throw err;
    }

    const [entry] = parse(await res.text(), prefix);
    return entry?.props['signature-auth'] as LinkSignature;
}

export function putToLink(
    serverUrl: string,
    kind: LinkKind,
    token: string,
    path: string,
    body: BodyInit,
    mime = 'application/octet-stream',
    headers: Record<string, string> = {},
) {
    return fetch(davUrl(serverUrl, linkPath(kind, token, path)), {
        method: 'PUT',
        headers: {'Content-Type': mime, ...REQUESTED_WITH, ...headers},
        body,
    });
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
