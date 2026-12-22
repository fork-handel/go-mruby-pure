// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import type {Resource} from '@plaatfm/core/client/rest/webdav';
import {downloadToDevice} from '@plaatfm/core/download';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

export const downloadFile = async (serverUrl: string, driveId: string, resource: Resource) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        // oc:downloadURL lets the browser do the download itself instead of buffering the file first.
        await downloadToDevice(
            client.source(driveId, resource.path),
            resource.name,
            resource.mime,
            resource.downloadURL,
        );
        return {name: resource.name};
    } catch (error) {
        logDebug('error on downloadFile', getFullErrorMessage(error));
        return {error};
    }
};

export const downloadArchive = async (serverUrl: string, archiverUrl: string, ids: string[], name: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        await downloadToDevice(client.archiveSource(archiverUrl, ids), name, 'application/zip');
        return {name};
    } catch (error) {
        logDebug('error on downloadArchive', getFullErrorMessage(error));
        return {error};
    }
};
