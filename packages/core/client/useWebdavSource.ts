import NetworkManager from '@plaatfm/core/managers/network_manager';
import type {Resource} from '@plaatfm/core/client/rest/webdav';

export type AuthedSource = {uri: string; headers: Record<string, string>} | undefined;

export const getSource = (serverUrl: string, driveId: string, path: string): AuthedSource => {
    try {
        return NetworkManager.getClient(serverUrl).source(driveId, path);
    } catch {
        return undefined;
    }
};

/** The PUT counterpart of `getSource`: where and how to write a file's bytes. */
export const getUploadSource = (serverUrl: string, driveId: string, path: string): AuthedSource => {
    try {
        return NetworkManager.getClient(serverUrl).uploadSource(driveId, path);
    } catch {
        return undefined;
    }
};

export const getPreviewSource = (
    serverUrl: string,
    driveId: string,
    path: string,
    options: {width: number; height: number; etag?: string; processor?: 'fit' | 'resize' | 'fill' | 'thumbnail'},
): AuthedSource => {
    try {
        return NetworkManager.getClient(serverUrl).previewSource(driveId, path, options);
    } catch {
        return undefined;
    }
};

export const getHlsSource = (serverUrl: string, driveId: string, path: string, etag?: string): AuthedSource => {
    try {
        return NetworkManager.getClient(serverUrl).hlsSource(driveId, path, etag);
    } catch {
        return undefined;
    }
};

/** The auth headers the per-server client sends, for callers that fetch a URL themselves. */
export const getRequestHeaders = (serverUrl: string, method = 'get'): Record<string, string> => {
    try {
        return NetworkManager.getClient(serverUrl).getRequestHeaders(method) as Record<string, string>;
    } catch {
        return {};
    }
};

export const getBaseUrl = (serverUrl: string): string => {
    try {
        return NetworkManager.getClient(serverUrl).getBaseUrl();
    } catch {
        return serverUrl;
    }
};

export const getDavUrl = (serverUrl: string, path: string): string => {
    try {
        return NetworkManager.getClient(serverUrl).getDavUrl(path);
    } catch {
        return `${serverUrl.replace(/\/+$/, '')}/dav${path}`;
    }
};

export const getUserPhotoSource = (
    serverUrl: string,
    userId: string,
): {uri: string; headers: Record<string, string>} | undefined => {
    try {
        return NetworkManager.getClient(serverUrl).userPhotoSource(userId);
    } catch {
        return undefined;
    }
};

export const getVersionSource = (
    serverUrl: string,
    fileId: string,
    versionKey: string,
): {uri: string; headers: Record<string, string>} | undefined => {
    try {
        return NetworkManager.getClient(serverUrl).versionSource(fileId, versionKey);
    } catch {
        return undefined;
    }
};

export const getOwnPhotoSource = (serverUrl: string): {uri: string; headers: Record<string, string>} | undefined => {
    try {
        return NetworkManager.getClient(serverUrl).ownPhotoSource();
    } catch {
        return undefined;
    }
};

export type {Resource};
