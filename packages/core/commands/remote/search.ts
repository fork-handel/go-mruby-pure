// File search through the per-server client.

import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

export const searchFiles = async (serverUrl: string, term: string, limit?: number | null) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const result = await client.search(term, limit);
        return {result};
    } catch (error) {
        logDebug('error on searchFiles', getFullErrorMessage(error));
        return {error};
    }
};
