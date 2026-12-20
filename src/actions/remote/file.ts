// File contents and byte streams. The per-server client stays here so editor
// routes and readers never build one.

import NetworkManager from '@/managers/network_manager';
import {getFullErrorMessage} from '@/utils/errors';
import {logDebug} from '@/utils/log';

export const fetchFileContent = async (serverUrl: string, driveId: string, path: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const content = await client.getFile(driveId, path);
        return {content};
    } catch (error) {
        logDebug('error on fetchFileContent', getFullErrorMessage(error));
        return {error};
    }
};

export const saveFileContent = async (
    serverUrl: string,
    driveId: string,
    path: string,
    body: string,
    mime: string,
    options: {etag?: string; overwrite?: boolean} = {},
) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        await client.putFile(driveId, path, body, mime, options);
        return {path};
    } catch (error) {
        logDebug('error on saveFileContent', getFullErrorMessage(error));
        return {error};
    }
};

export const fetchFileBytes = async (serverUrl: string, driveId: string, path: string, rangeStart?: number) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const {bytes, status} = await client.getBytes(driveId, path, rangeStart);
        return {bytes, status};
    } catch (error) {
        logDebug('error on fetchFileBytes', getFullErrorMessage(error));
        return {error};
    }
};

export const fetchPathForFileId = async (serverUrl: string, fileId: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const path = await client.getPathForFileId(fileId);
        return {path};
    } catch (error) {
        logDebug('error on fetchPathForFileId', getFullErrorMessage(error));
        return {error};
    }
};
