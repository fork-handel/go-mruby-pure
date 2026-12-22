import type ClientBase from '@plaatfm/core/client/base';
import type {Constructor} from '@plaatfm/core/client/client_types';
import {parse} from '@plaatfm/core/client/rest/webdav';

export interface ClientPathForFileIdMix {
    getPathForFileId: (fileId: string) => Promise<string>;
}

const ClientPathForFileId = <TBase extends Constructor<ClientBase>>(superclass: TBase) =>
    class extends superclass {
        getPathForFileId = async (fileId: string) => {
            const prefix = `/meta/${fileId}`;
            const xml = await (this as any).propfind(prefix, '<oc:meta-path-for-user/>', 0);
            const [entry] = parse(xml, prefix);
            const path = entry?.props['meta-path-for-user'];
            if (!path) throw new Error('No path for file id');
            return String(path);
        };
    };

export default ClientPathForFileId;
