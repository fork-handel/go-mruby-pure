// File contents and byte streams. The per-server client stays here so editor
// routes and readers never build one.

import type {ApplicationFileExtension} from '@plaatfm/extension-system/types';
import {getFileClaims} from '@plaatfm/core/queries/servers/apps';
import {creatableClaims} from '@plaatfm/core/utils/file_claims';
import {joinPath} from '@plaatfm/core/utils/path';
import DatabaseManager from '@plaatfm/core/database/manager';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {queryResourcesByPath} from '@plaatfm/core/queries/servers/resource';
import {resourceModelToResource} from '@plaatfm/core/utils/resources';
import {fetchResourcesByPath} from '@plaatfm/core/commands/remote/resource';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';
import {tryOpenURL} from '@plaatfm/core/utils/url';
import type {Resource} from '@plaatfm/core/client/rest/webdav';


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

/** Opens the web address a .url shortcut file points at. Only http(s) targets are opened. */
export const openShortcut = async (serverUrl: string, driveId: string, path: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const contents = await client.getFile(driveId, path);
        const match = contents.match(/^URL=([^\r\n]+)/m);
        if (!match) throw new Error('unable to extract url');
        const raw = match[1].trim();
        const candidate = /^[a-z][a-z\d+.-]*:(?!\d)/i.test(raw) ? raw : `https://${raw}`;
        const parsed = new URL(candidate);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('invalid shortcut URL');
        tryOpenURL(parsed.href);
        return {url: parsed.href};
    } catch (error) {
        logDebug('error on openShortcut', getFullErrorMessage(error));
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

/**
 * Creates the file and returns its path: through the app's own `createFileHandler` when it has one
 * (external's template copy), as a folder for folder-type claims, otherwise as an empty PUT.
 */
const createFromClaim = async (
    serverUrl: string,
    claim: ApplicationFileExtension,
    {driveId, currentFolder, fileName}: {driveId: string; currentFolder: Resource; fileName: string},
) => {
    if (claim.createFileHandler) {
        const resource = await claim.createFileHandler({fileName, driveId, currentFolder});
        return resource.path;
    }

    const client = NetworkManager.getClient(serverUrl);
    const path = joinPath(currentFolder.path, fileName);
    if (claim.type === 'folder') await client.mkcol(driveId, path);
    else await client.putFile(driveId, path, '', claim.mimeType ?? 'text/plain');
    return path;
};

/** Creates a file of the given type in a folder the way its app says to (template copy, empty file, or folder). */
export const createFileFromClaim = async (
    serverUrl: string,
    driveId: string,
    folderPath: string,
    fileName: string,
    extension: string,
) => {
    try {
        const {database} = DatabaseManager.getServerDatabaseAndOperator(serverUrl);
        const claim = creatableClaims(await getFileClaims(database)).find((candidate) => candidate.extension === extension);
        if (!claim) throw new Error(`No app creates .${extension} files`);

        const [model] = await queryResourcesByPath(database, driveId, folderPath).fetch();
        const currentFolder = model
            ? resourceModelToResource(model)
            : ({
                  id: '',
                  name: folderPath.split('/').filter(Boolean).pop() ?? '',
                  path: folderPath,
                  type: 'folder',
              } as never);

        const path = await createFromClaim(serverUrl, claim, {driveId, currentFolder, fileName});
        await fetchResourcesByPath(serverUrl, driveId, folderPath);
        return {path, routeName: claim.routeName};
    } catch (error) {
        logDebug('error on createFileFromClaim', getFullErrorMessage(error));
        return {error};
    }
};
