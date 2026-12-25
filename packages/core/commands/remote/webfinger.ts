// WebFinger discovery for the webfinger app: `<server>/.well-known/webfinger`
// is not part of the OpenCloud API surface, so the action keeps the plain
// request, but it owns the client headers the UI must not build itself.

import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

export type WebfingerLink = {rel: string; href: string};

export const resolveWebfinger = async (serverUrl: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const url = `${serverUrl}/.well-known/webfinger?resource=${encodeURIComponent(serverUrl)}`;
        const data = await client.get<{links?: WebfingerLink[]}>(url);
        return {links: data?.links ?? []};
    } catch (error) {
        logDebug('error on resolveWebfinger', getFullErrorMessage(error));
        return {error};
    }
};
