import type {RawClientResponse} from '@plaatfm/core/client/raw_response';
import type ClientBase from '@plaatfm/core/client/base';
import type {Constructor} from '@plaatfm/core/client/client_types';

import {parse, PROPS, toResource, type Resource} from '@plaatfm/core/client/rest/webdav';

// Lazy: NetworkManager imports the REST client (which mixes in this file), so a
// static import here is a require cycle. Resolved at call time, after init.
const fetchDav = (client: ClientBase, url: string, makeInit: () => RequestInit, baseUrl?: string): Promise<RawClientResponse> =>
    require('@plaatfm/core/managers/network_manager').default.fetchDavWithRefresh(client, url, makeInit, baseUrl);


export type SearchResult = {
    resources: Resource[];
    totalResults: number | null;
};

export interface ClientSearchMix {
    search: (term: string, limit?: number | null) => Promise<SearchResult>;
}

function escapeXml(value: string) {
    return value.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);
}

const ClientSearch = <TBase extends Constructor<ClientBase>>(superclass: TBase) =>
    class extends superclass {
        search = async (term: string, limit: number | null = 30): Promise<SearchResult> => {
            const limitElement = limit === null ? '' : `<oc:limit>${limit}</oc:limit>`;
            const res = await fetchDav(this, 
                this.getDavUrl('/spaces/'),
                () => ({
                    method: 'REPORT',
                    headers: {...this.getRequestHeaders('report'), 'Content-Type': 'application/xml'},
                    body: `<?xml version="1.0"?><oc:search-files xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns"><d:prop>${PROPS}</d:prop><oc:search><oc:pattern>${escapeXml(term)}</oc:pattern>${limitElement}</oc:search></oc:search-files>`,
                }),
                this.getBaseUrl(),
            );

            const range = res.headers?.['content-range'] ?? res.headers?.['Content-Range'];
            const resources = parse(String(res.data ?? ''), '').map((entry) => toResource(entry, this.vaultRoot));
            return {
                resources: resources.filter((r, i, all) => all.findIndex((o) => o.id === r.id) === i),
                totalResults: range ? Number(range.split('/')[1]) : null,
            };
        };
    };

export default ClientSearch;
