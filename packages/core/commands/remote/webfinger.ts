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
        const response = await fetch(url, {headers: client.getRequestHeaders('get') as Record<string, string>});
        if (!response.ok) {
            throw new Error(`${response.status} ${url}`);
        }
        const data = (await response.json()) as {links?: WebfingerLink[]};
        return {links: data.links ?? []};
    } catch (error) {
        logDebug('error on resolveWebfinger', getFullErrorMessage(error));
        return {error};
    }
};
