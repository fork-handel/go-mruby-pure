// Collaboration-service font management (the Office admin settings screen,
// ported from web-app-office-settings/src/App.vue). `/collaboration/*` is
// served by the same OpenCloud server as `/dav`, `/graph` and `/ocs`, just not
// under one of those prefixes, so it uses the per-server client directly.

import {Platform} from 'react-native';
import {UploadType, type File as FsFile} from 'expo-file-system';

import NetworkManager from '@plaatfm/core/managers/network_manager';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

import type {Font} from '@/screens/logged_in/admin-settings/fonts/fonts';
import type {ClientResponse} from '@plaatfm/core/client/network_client';

const collaborationUrl = (serverUrl: string, path: string) => `${serverUrl.replace(/\/+$/, '')}/collaboration${path}`;

export const fetchOfficeFonts = async (serverUrl: string) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const res = (await client.doFetch(
            collaborationUrl(serverUrl, '/fonts'),
            {method: 'get'},
            false,
        )) as ClientResponse;
        const data = (res.data ?? {}) as unknown as {fonts?: Font[]};
        return {fonts: data.fonts ?? []};
    } catch (error) {
        logDebug('error on fetchOfficeFonts', getFullErrorMessage(error));
        return {error};
    }
};

/**
 * Web: a browser File in a FormData body. Native: the picker's copy on disk,
 * streamed by expo-file-system as the same multipart POST (`font` field) — the
 * native API client takes no FormData body.
 */
export const uploadOfficeFont = async (serverUrl: string, file: File | FsFile) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        const url = collaborationUrl(serverUrl, '/fonts/manage/');
        if (Platform.OS !== 'web') {
            const onDisk = file as FsFile;
            const result = await onDisk
                .createUploadTask(url, {
                    httpMethod: 'POST',
                    uploadType: UploadType.MULTIPART,
                    fieldName: 'font',
                    // expo's File carries the mime type at runtime; the web typings stub it out.
                    mimeType: (onDisk as unknown as {type?: string}).type || 'application/octet-stream',
                    headers: client.getRequestHeaders('post'),
                })
                .uploadAsync();
            if (!result || result.status >= 400) {
                throw new Error(`font upload failed: ${result?.status ?? 'no response'} ${result?.body ?? ''}`);
            }
            return {};
        }
        const formData = new FormData();
        formData.append('font', file as File);
        await client.doFetch(url, {method: 'post', body: formData} as any);
        return {};
    } catch (error) {
        logDebug('error on uploadOfficeFont', getFullErrorMessage(error));
        return {error};
    }
};

export const deleteOfficeFont = async (serverUrl: string, font: Font) => {
    try {
        const client = NetworkManager.getClient(serverUrl);
        await client.doFetch(collaborationUrl(serverUrl, `/fonts/manage/${encodeURIComponent(font.file)}`), {
            method: 'delete',
        } as any);
        return {font};
    } catch (error) {
        logDebug('error on deleteOfficeFont', getFullErrorMessage(error));
        return {error};
    }
};
