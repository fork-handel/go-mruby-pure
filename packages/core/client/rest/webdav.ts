import {isApiError, isNotFound} from '@plaatfm/core/client/error';
import {fetchRaw, type RawClientResponse} from '@plaatfm/core/client/raw_response';
import {isInsideVault} from '@plaatfm/extension-system/vault';
import {XMLParser} from 'fast-xml-parser';
import {logDebug} from '@plaatfm/core/utils/log';

import type ClientBase from '@plaatfm/core/client/base';
import type {Constructor} from '@plaatfm/core/client/client_types';

import type {ClientResponse} from '@plaatfm/core/client/network_client';

// Lazy: NetworkManager imports the REST client (which mixes in this file), so a
// static import here is a require cycle. Resolved at call time, after init.
const fetchDav = (client: ClientBase, url: string, makeInit: () => RequestInit, baseUrl?: string): Promise<RawClientResponse> =>
    require('@plaatfm/core/managers/network_manager').default.fetchDavWithRefresh(client, url, makeInit, baseUrl);


export type Entry = {path: string; props: Record<string, any>};
export type Lock = {token: string; timeout?: string};

export type Resource = {
    id: string;
    fileId?: string;
    isInVault?: boolean;
    name: string;
    path: string;
    type: 'file' | 'folder';
    size: number;
    mtime: string;
    mime?: string;
    etag?: string;
    permissions: string;
    favorite: boolean;
    parentId?: string;
    owner?: {id?: string; displayName?: string};
    shareTypes?: number[];
    shareRoot?: string;
    locked?: boolean;
    lockOwner?: string;
    lockTime?: string;
    processing?: boolean;
    privateLink?: string;
    tags?: string[];
    hasPreview?: boolean;
    extraProps?: Record<string, unknown>;
    downloadURL?: string;
    audio?: Record<string, unknown>;
    image?: Record<string, unknown>;
    photo?: Record<string, unknown>;
    location?: Record<string, unknown>;
    motionPhoto?: Record<string, unknown>;
    livePhoto?: Record<string, unknown>;
    driveId?: string;
    hidden?: boolean;
    syncEnabled?: boolean;
    sharedWith?: {id?: string; displayName?: string; shareType: number}[];
    sharedBy?: {id?: string; displayName?: string}[];
    deletedAt?: string;
};

export type DeletedResource = Resource & {deletedAt: string};

export interface ClientWebdavMix {
    propfind: (prefix: string, props: string, depth: number | 'infinity') => Promise<string>;
    list: (
        driveId: string,
        path?: string,
        options?: {depth?: number | 'infinity'; extraProps?: string[]},
    ) => Promise<{self: Resource; children: Resource[]}>;
    listTrash: (driveId: string) => Promise<DeletedResource[]>;
    getFile: (driveId: string, path: string) => Promise<string>;
    getBytes: (driveId: string, path: string, rangeStart?: number) => Promise<{bytes: ArrayBuffer; status: number}>;
    putFile: (
        driveId: string,
        path: string,
        body: BodyInit,
        mime?: string,
        options?: {etag?: string; overwrite?: boolean},
    ) => Promise<any>;
    move: (driveId: string, from: string, to: string, overwrite?: boolean) => Promise<any>;
    copy: (driveId: string, from: string, to: string, overwrite?: boolean) => Promise<any>;
    copyCrossDrive: (
        fromDriveId: string,
        fromPath: string,
        toDriveId: string,
        toPath: string,
        overwrite?: boolean,
    ) => Promise<any>;
    mkcol: (driveId: string, path: string) => Promise<any>;
    remove: (driveId: string, path: string) => Promise<any>;
    emptyTrash: (driveId: string) => Promise<any>;
    restore: (driveId: string, id: string, to: string, overwrite?: boolean) => Promise<any>;
    stat: (driveId: string, path: string, options?: {extraProps?: string[]}) => Promise<Resource>;
    exists: (driveId: string, path: string) => Promise<boolean>;
    head: (driveId: string, path: string) => Promise<any>;
    listDeep: (
        driveId: string,
        path?: string,
        extraProps?: string[],
    ) => Promise<{self: Resource; children: Resource[]}>;
    mkcolDeep: (driveId: string, path: string) => Promise<void>;
    compliance: (driveId: string, path?: string) => Promise<{compliance: string[]; methods: string[]}>;
    quota: (driveId: string, path?: string) => Promise<{used?: number; available?: number}>;
    lock: (
        driveId: string,
        path: string,
        options?: {owner?: string; timeout?: string; refresh?: string},
    ) => Promise<Lock>;
    refreshLock: (driveId: string, path: string, token: string, timeout?: string) => Promise<Lock>;
    unlock: (driveId: string, path: string, token: string) => Promise<any>;
    putRange: (
        driveId: string,
        path: string,
        start: number,
        end: number,
        body: BodyInit,
        options?: {method?: 'PATCH' | 'PUT'},
    ) => Promise<any>;
    removeProperties: (driveId: string, path: string, names: string[]) => Promise<any>;
    setProperties: (driveId: string, path: string, properties: Record<string, string>) => Promise<any>;
    uploadSource: (driveId: string, path: string) => {uri: string; headers: Record<string, string>};
    customRequest: (driveId: string, path: string, init: RequestInit) => Promise<any>;
    archiveSource: (archiverUrl: string, fileIds: string[]) => {uri: string; headers: Record<string, string>};
    source: (driveId: string, path: string) => {uri: string; headers: Record<string, string>};
    previewSource: (
        driveId: string,
        path: string,
        options: {width: number; height: number; etag?: string; processor?: 'fit' | 'resize' | 'fill' | 'thumbnail'},
    ) => {uri: string; headers: Record<string, string>};
    hlsSource: (driveId: string, path: string, etag?: string) => {uri: string; headers: Record<string, string>};
}

const parser = new XMLParser({removeNSPrefix: true, ignoreAttributes: true, parseTagValue: false});

function lockField(lockdiscovery: unknown, field: string): string | undefined {
    const active = (lockdiscovery as {activelock?: Record<string, unknown>})?.activelock;
    const value = active?.[field];
    return value === undefined || value === null ? undefined : String(value);
}

export const PROPS = [
    '<oc:fileid/>',
    '<oc:file-parent/>',
    '<oc:permissions/>',
    '<oc:size/>',
    '<oc:favorite/>',
    '<oc:name/>',
    '<oc:owner-id/>',
    '<oc:owner-display-name/>',
    '<oc:share-types/>',
    '<oc:shareroot/>',
    '<oc:privatelink/>',
    '<oc:tags/>',
    '<oc:processing/>',
    '<d:lockdiscovery/>',
    '<d:getcontentlength/>',
    '<d:getcontenttype/>',
    '<d:getlastmodified/>',
    '<d:getetag/>',
    '<d:resourcetype/>',
    '<oc:has-preview/>',
    '<oc:downloadURL/>',
    '<oc:audio/>',
    '<oc:image/>',
    '<oc:photo/>',
    '<oc:location/>',
    '<oc:motion-photo/>',
    '<oc:live-photo/>',
].join('');

export const TRASH_PROPS = [
    '<oc:fileid/>',
    '<d:getcontentlength/>',
    '<d:resourcetype/>',
    '<oc:trashbin-original-filename/>',
    '<oc:trashbin-original-location/>',
    '<oc:trashbin-delete-datetime/>',
].join('');

const registered = new Set<string>();
export function registerExtraProp(name: string) {
    registered.add(name);
    return () => registered.delete(name);
}

const localName = (name: string) => name.split(':').pop() ?? name;

function propsFor(extra: string[] = []) {
    const names = [...registered, ...extra];
    return PROPS + names.map((name) => `<${name}/>`).join('');
}

function withExtraProps(entry: Entry, resource: Resource, extra: string[]) {
    const names = [...registered, ...extra];
    if (!names.length) return resource;
    const extraProps: Record<string, unknown> = {};
    for (const name of names) {
        const value = entry.props[localName(name)];
        if (value !== undefined) extraProps[name] = value;
    }
    return Object.keys(extraProps).length ? {...resource, extraProps} : resource;
}

const joinPath = (...parts: (string | undefined)[]) =>
    '/' +
    parts
        .filter(Boolean)
        .join('/')
        .replace(/\/+/g, '/')
        .replace(/^\/|\/$/g, '');

export const spacesPath = (driveId: string, path = '/') => joinPath('spaces', driveId, path);
const trashPath = (driveId: string, path = '') => joinPath('spaces', 'trash-bin', driveId, path);

function toArray<T>(value: T | T[] | undefined): T[] {
    if (value === undefined || value === null) return [];
    return Array.isArray(value) ? value : [value];
}

function okProps(response: any): Record<string, any> {
    return toArray(response?.propstat)
        .filter((p: any) => String(p?.status ?? '').includes(' 200 '))
        .reduce((acc: any, p: any) => ({...acc, ...p.prop}), {});
}

function relativePath(href: string, prefix: string) {
    const decoded = decodeURIComponent(href).replace(/\/+$/, '');
    const base = `/dav${prefix}`;
    const rest = decoded.startsWith(base) ? decoded.slice(base.length) : decoded;
    return rest.startsWith('/') ? rest : `/${rest}`;
}

export function parse(xml: string, prefix: string): Entry[] {
    return toArray<any>(parser.parse(xml)?.multistatus?.response).map((r) => ({
        path: relativePath(String(r.href ?? ''), prefix),
        props: okProps(r),
    }));
}

const asRecord = (value: unknown) =>
    typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : undefined;

export function toResource({path, props: p}: Entry, vaultRoot?: string | null): Resource {
    const isFolder = typeof p.resourcetype === 'object' && p.resourcetype !== null;
    return {
        id: String(p.fileid ?? path),
        fileId: p.fileid ? String(p.fileid) : undefined,
        isInVault: isInsideVault(path, vaultRoot),
        name: path.split('/').pop() || '/',
        path,
        type: isFolder ? 'folder' : 'file',
        size: Number((isFolder ? p.size : p.getcontentlength) ?? 0),
        mtime: String(p.getlastmodified ?? ''),
        mime: p.getcontenttype ? String(p.getcontenttype) : undefined,
        etag: p.getetag ? String(p.getetag) : undefined,
        permissions: String(p.permissions ?? ''),
        favorite: String(p.favorite ?? '0') === '1',
        parentId: p['file-parent'] ? String(p['file-parent']) : undefined,
        owner:
            p['owner-id'] || p['owner-display-name']
                ? {
                      id: p['owner-id'] ? String(p['owner-id']) : undefined,
                      displayName: p['owner-display-name'] ? String(p['owner-display-name']) : undefined,
                  }
                : undefined,
        shareTypes: toArray(p['share-types']?.['share-type']).map(Number).filter(Number.isFinite),
        shareRoot: p.shareroot ? String(p.shareroot) : undefined,
        locked: typeof p.lockdiscovery === 'object' && p.lockdiscovery !== null,
        lockOwner: lockField(p.lockdiscovery, 'owner'),
        lockTime: lockField(p.lockdiscovery, 'timeout'),
        processing: String(p.processing ?? 'false') === 'true',
        privateLink: p.privatelink ? String(p.privatelink) : undefined,
        tags: String(p.tags ?? '')
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean),
        hasPreview: ['1', 'true'].includes(String(p['has-preview'] ?? '')),
        downloadURL: p.downloadURL ? String(p.downloadURL) : undefined,
        audio: asRecord(p.audio),
        image: asRecord(p.image),
        photo: asRecord(p.photo),
        location: asRecord(p.location),
        motionPhoto: asRecord(p['motion-photo']),
        livePhoto: asRecord(p['live-photo']),
    };
}

const escapeXmlText = (value: string) => value.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);

const ClientWebdav = <TBase extends Constructor<ClientBase>>(superclass: TBase) =>
    class extends superclass {
        propfind = async (prefix: string, props: string, depth: number | 'infinity') => {
            logDebug('ClientWebdav: PROPFIND starting', prefix);
            const res = await fetchDav(this, 
                this.getDavUrl(prefix),
                () => ({
                    method: 'PROPFIND',
                    headers: {
                        ...this.getRequestHeaders('propfind'),
                        Depth: String(depth),
                        'Content-Type': 'application/xml',
                    },
                    body: `<?xml version="1.0"?><d:propfind xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns"><d:prop>${props}</d:prop></d:propfind>`,
                }),
                this.getBaseUrl(),
            );
            logDebug('ClientWebdav: PROPFIND response received', prefix);
            return String(res.data ?? '');
        };

        list = async (
            driveId: string,
            path = '/',
            {depth = 1, extraProps = []}: {depth?: number | 'infinity'; extraProps?: string[]} = {},
        ) => {
            const prefix = spacesPath(driveId, path);
            const xml = await this.propfind(prefix, propsFor(extraProps), depth);
            const [self, ...children] = parse(xml, spacesPath(driveId)).map((entry) =>
                withExtraProps(entry, toResource(entry, this.vaultRoot), extraProps),
            );
            return {self, children};
        };

        listTrash = async (driveId: string): Promise<DeletedResource[]> => {
            const prefix = trashPath(driveId);
            const xml = await this.propfind(prefix, TRASH_PROPS, 1);
            const [, ...entries] = parse(xml, prefix);
            return entries.map((entry) => ({
                ...toResource(entry, this.vaultRoot),
                // Trash entries are addressed by their href name (the trashed
                // item's id). toResource falls back to the full href path when the
                // server omits oc:fileid, which would put a leading slash into
                // graph/meta URLs built from the id.
                id: entry.path.replace(/^\/+/, ''),
                name: String(entry.props['trashbin-original-filename'] ?? ''),
                path: String(entry.props['trashbin-original-location'] ?? ''),
                deletedAt: String(entry.props['trashbin-delete-datetime'] ?? ''),
            }));
        };

        getFile = async (driveId: string, path: string) => {
            const res = (await this.doFetch(
                this.getDavUrl(spacesPath(driveId, path)),
                {method: 'get'},
                false,
            )) as ClientResponse;
            return String(res.data ?? '');
        };

        getBytes = async (driveId: string, path: string, rangeStart?: number) => {
            const makeHeaders = () => {
                const headers: Record<string, string> = this.getRequestHeaders('get');
                if (rangeStart !== undefined) headers.Range = `bytes=${rangeStart}-`;
                return headers;
            };
            let response = await fetchRaw(this.getDavUrl(spacesPath(driveId, path)), {
                method: 'GET',
                headers: makeHeaders(),
            });
            // Same 401 refresh-retry as the other transports (ClientBase):
            // raw ranged reads bypass both doFetchWithTracking and fetchDav.
            // Only a rejected refresh ends the session (see ClientBase).
            if (response.status === 401 && this.tokenRefresher) {
                let token: string | undefined;
                try {
                    token = await this.tokenRefresher();
                } catch (refreshError) {
                    this.authFailureHandler?.(refreshError);
                }
                if (token) {
                    this.setClientCredentials(token);
                    response = await fetchRaw(this.getDavUrl(spacesPath(driveId, path)), {
                        method: 'GET',
                        headers: makeHeaders(),
                    });
                }
            }
            return {bytes: await response.arrayBuffer(), status: response.status};
        };

        putFile = async (
            driveId: string,
            path: string,
            body: BodyInit,
            mime = 'application/octet-stream',
            {etag, overwrite}: {etag?: string; overwrite?: boolean} = {},
        ) => {
            const headers: Record<string, string> = {'Content-Type': mime};
            if (etag) headers['If-Match'] = etag;
            else if (!overwrite) headers['If-None-Match'] = '*';
            return this.doFetch(this.getDavUrl(spacesPath(driveId, path)), {
                method: 'put',
                headers,
                body: body as any,
            } as any);
        };

        private transfer = async (method: 'MOVE' | 'COPY', from: string, to: string, overwrite: boolean) => {
            const res = await fetchDav(this, 
                this.getDavUrl(from),
                () => ({
                    method,
                    headers: {
                        ...this.getRequestHeaders(method),
                        Destination: `${this.getBaseUrl()}/dav${this.encodePath(to)}`,
                        Overwrite: overwrite ? 'T' : 'F',
                    },
                }),
                this.getBaseUrl(),
            );
            return res.data ?? {};
        };

        move = async (driveId: string, from: string, to: string, overwrite = false) => {
            return this.transfer('MOVE', spacesPath(driveId, from), spacesPath(driveId, to), overwrite);
        };

        copy = async (driveId: string, from: string, to: string, overwrite = false) => {
            return this.transfer('COPY', spacesPath(driveId, from), spacesPath(driveId, to), overwrite);
        };

        copyCrossDrive = async (
            fromDriveId: string,
            fromPath: string,
            toDriveId: string,
            toPath: string,
            overwrite = false,
        ) => {
            return this.transfer('COPY', spacesPath(fromDriveId, fromPath), spacesPath(toDriveId, toPath), overwrite);
        };

        mkcol = async (driveId: string, path: string) => {
            const res = await fetchDav(this, 
                this.getDavUrl(spacesPath(driveId, path)),
                () => ({
                    method: 'MKCOL',
                    headers: this.getRequestHeaders('mkcol'),
                }),
                this.getBaseUrl(),
            );
            return res.data ?? {};
        };

        remove = async (driveId: string, path: string) => {
            return this.doFetch(this.getDavUrl(spacesPath(driveId, path)), {method: 'delete'} as any);
        };

        emptyTrash = async (driveId: string) => {
            return this.doFetch(this.getDavUrl(trashPath(driveId)), {method: 'delete'} as any);
        };

        restore = async (driveId: string, id: string, to: string, overwrite = false) => {
            return this.transfer('MOVE', trashPath(driveId, id), spacesPath(driveId, to), overwrite);
        };

        stat = async (
            driveId: string,
            path: string,
            {extraProps = []}: {extraProps?: string[]} = {},
        ): Promise<Resource> => {
            const prefix = spacesPath(driveId, path);
            const xml = await this.propfind(prefix, propsFor(extraProps), 0);
            const [self] = parse(xml, spacesPath(driveId));
            return withExtraProps(self, toResource(self, this.vaultRoot), extraProps);
        };

        exists = async (driveId: string, path: string) => {
            try {
                await this.stat(driveId, path);
                return true;
            } catch (e) {
                if (isNotFound(e)) return false;
                throw e;
            }
        };

        head = async (driveId: string, path: string) => {
            return this.doFetch(
                this.getDavUrl(spacesPath(driveId, path)),
                {method: 'head'},
                false,
            ) as Promise<ClientResponse>;
        };

        listDeep = async (driveId: string, path = '/', extraProps: string[] = []) => {
            return this.list(driveId, path, {depth: 'infinity', extraProps});
        };

        mkcolDeep = async (driveId: string, path: string) => {
            const segments = path.split('/').filter(Boolean);
            for (let i = 0; i < segments.length; i += 1) {
                const partial = `/${segments.slice(0, i + 1).join('/')}`;
                try {
                    await this.mkcol(driveId, partial);
                } catch (e) {
                    if (!isApiError(e) || ![405, 409].includes((e as any).status)) throw e;
                }
            }
        };

        compliance = async (driveId: string, path = '/') => {
            const res = await fetchDav(this, 
                this.getDavUrl(spacesPath(driveId, path)),
                () => ({
                    method: 'OPTIONS',
                    headers: this.getRequestHeaders('options'),
                }),
                this.getBaseUrl(),
            );
            const header = (name: string) => res.headers?.[name] ?? res.headers?.[name.toLowerCase()] ?? '';
            const list = (value: string) =>
                value
                    .split(',')
                    .map((item) => item.trim())
                    .filter(Boolean);
            return {compliance: list(header('DAV')), methods: list(header('Allow'))};
        };

        quota = async (driveId: string, path = '/') => {
            const xml = await this.propfind(
                spacesPath(driveId, path),
                '<d:quota-available-bytes/><d:quota-used-bytes/>',
                0,
            );
            const [self] = parse(xml, '');
            const number = (value: unknown) => {
                const parsed = Number(value);
                return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
            };
            return {
                used: number(self?.props['quota-used-bytes']),
                available: number(self?.props['quota-available-bytes']),
            };
        };

        lock = async (
            driveId: string,
            path: string,
            {
                owner,
                timeout = 'Infinite, Second-4100000000',
                refresh,
            }: {owner?: string; timeout?: string; refresh?: string} = {},
        ): Promise<Lock> => {
            const res = await fetchDav(this, 
                this.getDavUrl(spacesPath(driveId, path)),
                () => {
                    const headers: Record<string, string> = {
                        ...this.getRequestHeaders('lock'),
                        Accept: 'text/plain,application/xml',
                        Timeout: timeout,
                        'Content-Type': 'application/xml',
                    };
                    if (refresh) headers.If = refresh;
                    return {
                        method: 'LOCK',
                        headers,
                        body: `<?xml version="1.0" encoding="utf-8"?><d:lockinfo xmlns:d="DAV:"><d:lockscope><d:exclusive/></d:lockscope><d:locktype><d:write/></d:locktype>${owner ? `<d:owner><d:href>${escapeXmlText(owner)}</d:href></d:owner>` : ''}</d:lockinfo>`,
                    };
                },
                this.getBaseUrl(),
            );
            const active = new XMLParser({removeNSPrefix: true, ignoreAttributes: true}).parse(String(res.data ?? ''))
                ?.prop?.lockdiscovery?.activelock;
            const token = active?.locktoken?.href;
            if (!token) throw new Error('No lock token received');
            return {token: String(token), timeout: active?.timeout ? String(active.timeout) : undefined};
        };

        refreshLock = async (driveId: string, path: string, token: string, timeout?: string) => {
            return this.lock(driveId, path, {refresh: `(<${token}>)`, timeout});
        };

        unlock = async (driveId: string, path: string, token: string) => {
            const res = await fetchDav(this, 
                this.getDavUrl(spacesPath(driveId, path)),
                () => ({
                    method: 'UNLOCK',
                    headers: {...this.getRequestHeaders('unlock'), 'Lock-Token': `<${token}>`},
                }),
                this.getBaseUrl(),
            );
            return res.data ?? {};
        };

        putRange = async (
            driveId: string,
            path: string,
            start: number,
            end: number,
            body: BodyInit,
            {method = 'PATCH'}: {method?: 'PATCH' | 'PUT'} = {},
        ) => {
            if (start < 0 || end < start) throw new Error(`Invalid update range ${start}-${end}`);
            const headers: Record<string, string> = {
                'Content-Type':
                    method === 'PATCH' ? 'application/x-sabredav-partialupdate' : 'application/octet-stream',
                'Content-Length': String(end - start + 1),
            };
            if (method === 'PATCH') headers['X-Update-Range'] = `bytes=${start}-${end}`;
            else headers['Content-Range'] = `bytes ${start}-${end}/*`;
            return this.doFetch(this.getDavUrl(spacesPath(driveId, path)), {
                method: method.toLowerCase() as any,
                headers,
                body: body as any,
            } as any);
        };

        removeProperties = async (driveId: string, path: string, names: string[]) => {
            const res = await fetchDav(this, 
                this.getDavUrl(spacesPath(driveId, path)),
                () => ({
                    method: 'PROPPATCH',
                    headers: {...this.getRequestHeaders('proppatch'), 'Content-Type': 'application/xml'},
                    body: `<?xml version="1.0"?><d:propertyupdate xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns"><d:remove><d:prop>${names.map((name) => `<${name}/>`).join('')}</d:prop></d:remove></d:propertyupdate>`,
                }),
                this.getBaseUrl(),
            );
            return res.data ?? {};
        };

        setProperties = async (driveId: string, path: string, properties: Record<string, string>) => {
            const set = Object.entries(properties)
                .map(([name, value]) => {
                    const qualified = name.includes(':') ? name : `oc:${name}`;
                    return `<${qualified}>${value}</${qualified}>`;
                })
                .join('');

            const res = await fetchDav(this, 
                this.getDavUrl(spacesPath(driveId, path)),
                () => ({
                    method: 'PROPPATCH',
                    headers: {...this.getRequestHeaders('proppatch'), 'Content-Type': 'application/xml'},
                    body:
                        `<?xml version="1.0"?><d:propertyupdate xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns">` +
                        `<d:set><d:prop>${set}</d:prop></d:set></d:propertyupdate>`,
                }),
                this.getBaseUrl(),
            );
            return res.data ?? {};
        };

        source = (driveId: string, path: string) => {
            return {
                uri: this.getDavUrl(spacesPath(driveId, path)),
                headers: this.getRequestHeaders('get') as Record<string, string>,
            };
        };

        previewSource = (
            driveId: string,
            path: string,
            {
                width,
                height,
                etag,
                processor,
            }: {width: number; height: number; etag?: string; processor?: 'fit' | 'resize' | 'fill' | 'thumbnail'},
        ) => {
            const query = new URLSearchParams({
                scalingup: '0',
                preview: '1',
                a: '1',
                x: String(width),
                y: String(height),
            });
            if (processor) query.set('processor', processor);
            if (etag) query.set('c', etag.replaceAll('"', ''));
            return {
                uri: `${this.getDavUrl(spacesPath(driveId, path))}?${query}`,
                headers: this.getRequestHeaders('get') as Record<string, string>,
            };
        };

        hlsSource = (driveId: string, path: string, etag?: string) => {
            const query = new URLSearchParams({hls: 'master.m3u8'});
            if (etag) query.set('c', etag.replaceAll('"', ''));
            return {
                uri: `${this.getDavUrl(spacesPath(driveId, path))}?${query}`,
                headers: this.getRequestHeaders('get') as Record<string, string>,
            };
        };

        uploadSource = (driveId: string, path: string) => {
            return {
                uri: this.getDavUrl(spacesPath(driveId, path)),
                headers: this.getRequestHeaders('put') as Record<string, string>,
            };
        };

        customRequest = async (driveId: string, path: string, init: RequestInit) => {
            const method = (init.method || 'GET').toUpperCase();
            const res = await fetchDav(this, 
                this.getDavUrl(spacesPath(driveId, path)),
                () => ({
                    method,
                    headers: {
                        ...this.getRequestHeaders(method),
                        ...(init.headers as Record<string, string> | undefined),
                    },
                    body: init.body as BodyInit | undefined,
                }),
                this.getBaseUrl(),
            );
            return res.data ?? {};
        };

        archiveSource = (archiverUrl: string, fileIds: string[]) => {
            const base = /^https?:\/\//i.test(archiverUrl) ? archiverUrl : `${this.getBaseUrl()}${archiverUrl}`;
            const query = fileIds.map((id) => `id=${encodeURIComponent(id)}`).join('&');
            return {uri: `${base}?${query}`, headers: this.getRequestHeaders('get') as Record<string, string>};
        };
    };

export default ClientWebdav;
