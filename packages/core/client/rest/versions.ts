import type {RawClientResponse} from '@plaatfm/core/client/raw_response';
import type ClientBase from '@plaatfm/core/client/base';
import type {Constructor} from '@plaatfm/core/client/client_types';
import {parse, spacesPath} from '@plaatfm/core/client/rest/webdav';

// Lazy: NetworkManager imports the REST client (which mixes in this file), so a
// static import here is a require cycle. Resolved at call time, after init.
const fetchDav = (client: ClientBase, url: string, makeInit: () => RequestInit, baseUrl?: string): Promise<RawClientResponse> =>
    require('@plaatfm/core/managers/network_manager').default.fetchDavWithRefresh(client, url, makeInit, baseUrl);


export type FileVersion = {
    /** The version id, which is the last segment of its meta path. */
    key: string;
    mtime: string;
    size: number;
};

export interface ClientVersionsMix {
    listFileVersions: (fileId: string) => Promise<FileVersion[]>;
    restoreFileVersion: (driveId: string, fileId: string, versionKey: string, path: string) => Promise<any>;
    versionSource: (fileId: string, versionKey: string) => {uri: string; headers: Record<string, string>};
}

const VERSION_PROPS = '<d:getcontentlength/><d:getlastmodified/><d:getetag/><d:resourcetype/>';

const ClientVersions = <TBase extends Constructor<ClientBase>>(superclass: TBase) =>
    class extends superclass {
        listFileVersions = async (fileId: string): Promise<FileVersion[]> => {
            const prefix = `/meta/${fileId}/v`;
            const res = await fetchDav(this, 
                this.getDavUrl(prefix),
                () => ({
                    method: 'PROPFIND',
                    headers: {...this.getRequestHeaders('propfind'), Depth: '1', 'Content-Type': 'application/xml'},
                    body: `<?xml version="1.0"?><d:propfind xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns"><d:prop>${VERSION_PROPS}</d:prop></d:propfind>`,
                }),
                this.getBaseUrl(),
            );
            const xml = String(res.data ?? '');
            const [, ...versions] = parse(xml, prefix);
            return versions.map((entry) => ({
                key: entry.path.split('/').filter(Boolean).pop() ?? '',
                mtime: String(entry.props.getlastmodified ?? ''),
                size: Number(entry.props.getcontentlength ?? 0),
            }));
        };

        /**
         * Restoring copies the version back over the file. web-client targets
         * `files/<webDavPath>` here rather than the plain drive path — kept verbatim
         * from restoreFileVersion.ts.
         */
        restoreFileVersion = async (driveId: string, fileId: string, versionKey: string, path: string) => {
            const res = await fetchDav(this, 
                this.getDavUrl(`/meta/${fileId}/v/${versionKey}`),
                () => ({
                    method: 'COPY',
                    headers: {
                        ...this.getRequestHeaders('copy'),
                        Destination: this.getDavUrl(`/files${spacesPath(driveId, path)}`),
                        Overwrite: 'T',
                    },
                }),
                this.getBaseUrl(),
            );
            return res.data ?? {};
        };

        /** A version's bytes/source, for the download button in the versions panel. */
        versionSource = (fileId: string, versionKey: string) => {
            const uri = this.getDavUrl(`/meta/${fileId}/v/${versionKey}`);
            return {uri, headers: this.getRequestHeaders('get') as Record<string, string>};
        };
    };

export default ClientVersions;
