import NetworkManager from '@plaatfm/core/managers/network_manager';
import {setCapabilitiesState} from '@plaatfm/core/store/capabilities_store';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

export const fetchCapabilities = async (serverUrl: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {capabilities, version} = await client.getCapabilities();
        // Keyed by serverUrl: a slower response for another server writes to
        // that server's state, never the active one's.
        setCapabilitiesState(serverUrl, {capabilities, version});
        return {capabilities, version};
    } catch (error) {
        logDebug('error on fetchCapabilities', getFullErrorMessage(error));
        return {error};
    }
};
