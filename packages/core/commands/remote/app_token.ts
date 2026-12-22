// Personal access tokens (OpenCloud auth-app `/auth-app/tokens`).

import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

export const fetchAppTokens = async (serverUrl: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const tokens = await client.getAppTokens();
        return {tokens};
    } catch (error) {
        logDebug('error on fetchAppTokens', getFullErrorMessage(error));
        return {error};
    }
};

export const createAppToken = async (serverUrl: string, label: string, expiry: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const token = await client.createAppToken(label, expiry);
        return {token};
    } catch (error) {
        logDebug('error on createAppToken', getFullErrorMessage(error));
        return {error};
    }
};

export const deleteAppToken = async (serverUrl: string, token: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        await client.deleteAppToken(token);
        return {token};
    } catch (error) {
        logDebug('error on deleteAppToken', getFullErrorMessage(error));
        return {error};
    }
};
