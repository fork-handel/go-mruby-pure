// ScienceMesh (OCM federation) actions. The UI never builds a client itself.

import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

export const fetchScienceMeshInvites = async (serverUrl: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const invites = await client.listScienceMeshInvites();
        return {invites};
    } catch (error) {
        logDebug('error on fetchScienceMeshInvites', getFullErrorMessage(error));
        return {error};
    }
};

export const generateScienceMeshInvite = async (serverUrl: string, description?: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const invite = await client.generateScienceMeshInvite(description);
        return {invite};
    } catch (error) {
        logDebug('error on generateScienceMeshInvite', getFullErrorMessage(error));
        return {error};
    }
};

export const acceptScienceMeshInvite = async (serverUrl: string, token: string, providerDomain: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        await client.acceptScienceMeshInvite(token, providerDomain);
        return {};
    } catch (error) {
        logDebug('error on acceptScienceMeshInvite', getFullErrorMessage(error));
        return {error};
    }
};

export const fetchAcceptedScienceMeshUsers = async (serverUrl: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const users = await client.findAcceptedScienceMeshUsers();
        return {users};
    } catch (error) {
        logDebug('error on fetchAcceptedScienceMeshUsers', getFullErrorMessage(error));
        return {error};
    }
};

export const deleteAcceptedScienceMeshUser = async (serverUrl: string, idp: string, userId: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        await client.deleteAcceptedScienceMeshUser(idp, userId);
        return {idp, userId};
    } catch (error) {
        logDebug('error on deleteAcceptedScienceMeshUser', getFullErrorMessage(error));
        return {error};
    }
};

export const fetchScienceMeshFederations = async (serverUrl: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const federations = await client.listScienceMeshFederations();
        return {federations};
    } catch (error) {
        logDebug('error on fetchScienceMeshFederations', getFullErrorMessage(error));
        return {error};
    }
};

export const discoverScienceMeshProvider = async (serverUrl: string, domain: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const discovery = await client.discoverScienceMeshProvider(domain);
        return {discovery};
    } catch (error) {
        logDebug('error on discoverScienceMeshProvider', getFullErrorMessage(error));
        return {error};
    }
};
