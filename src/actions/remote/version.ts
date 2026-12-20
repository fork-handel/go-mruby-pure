import DatabaseManager from '@/database/manager';
import NetworkManager from '@/managers/network_manager';
import {getFullErrorMessage} from '@/utils/errors';
import {logDebug} from '@/utils/log';

export const fetchFileVersions = async (serverUrl: string, fileId: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const versions = await client.listFileVersions(fileId);
        return {versions};
    } catch (error) {
        logDebug('error on fetchFileVersions', getFullErrorMessage(error));
        return {error};
    }
};

export const restoreFileVersion = async (
    serverUrl: string,
    driveId: string,
    fileId: string,
    versionKey: string,
    path: string,
) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        await client.restoreFileVersion(driveId, fileId, versionKey, path);
        return {versionKey};
    } catch (error) {
        logDebug('error on restoreFileVersion', getFullErrorMessage(error));
        return {error};
    }
};
