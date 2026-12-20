import type ClientBase from '@/api/base';
import type {Constructor} from '@/api/client_types';
import type {Resource} from '@/api/rest/webdav';

export interface ClientFavoritesMix {
    getFavorites: () => Promise<Resource[]>;
}

const ClientFavorites = <TBase extends Constructor<ClientBase>>(superclass: TBase) =>
    class extends superclass {
        getFavorites = async (): Promise<Resource[]> => {
            // opencloud-web's FolderLoaderFavorites uses a SEARCH for `is:favorite`.
            // The `oc:filter-files` REPORT on /spaces/ is rejected by the server (400).
            const {resources} = await (
                this as unknown as {search: (term: string, limit: number | null) => Promise<{resources: Resource[]}>}
            ).search('is:favorite', null);
            return resources;
        };
    };

export default ClientFavorites;
