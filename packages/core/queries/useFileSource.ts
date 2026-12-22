import {useMemo} from 'react';
import type {AudioSource} from 'expo-audio';
import type {ImageSource} from 'expo-image';
import type {VideoSource} from 'expo-video';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import {getPreviewSource, getSource} from '@plaatfm/core/client/useWebdavSource';
import {useServerUrl} from '@plaatfm/core/context/server';

export type AuthedSource = {uri: string; headers: Record<string, string>};

/**
 * The native half of the authenticated-file source (Metro loads
 * `useFileSource.web.ts` instead when bundling for web — see React Native's
 * platform-specific extensions).
 *
 * On native, a native PDF/media view takes the {uri, headers} pair directly,
 * so there is nothing to download up front: the source is handed straight
 * through.
 */
export function useFileObjectUrl(authed: AuthedSource | undefined) {
    return authed?.uri;
}

/**
 * expo-image's ImageSource. It sends `headers` itself on every platform (on
 * web it fetches the bytes and swaps in an object URL internally), so both
 * halves of this module hand the dav source straight over.
 */
export function useImageSource(
    driveId: string | undefined,
    resource: Pick<Resource, 'path' | 'etag'> | undefined,
    /** Omit for the full-size file; pass dimensions for a server thumbnail. */
    dimensions?: {width: number; height: number; processor?: 'fit' | 'thumbnail'},
): ImageSource | undefined {
    const serverUrl = useServerUrl();
    // Memoised on the url's own parts, not on `dimensions`, which every caller
    // builds fresh. expo-image compares the source by identity: handing it a new
    // object each render made it drop the loaded image and fetch again, so the
    // preview flickered continuously and often showed nothing at all, because
    // each render cancelled the fetch the one before it had started.
    const {width, height, processor} = dimensions ?? {};
    return useMemo(() => {
        if (!serverUrl || !driveId || !resource?.path) return undefined;
        return width && height
            ? getPreviewSource(serverUrl, driveId, resource.path, {width, height, processor, etag: resource.etag})
            : getSource(serverUrl, driveId, resource.path);
    }, [serverUrl, driveId, resource?.path, resource?.etag, width, height, processor]);
}

/**
 * `expo-video`'s VideoSource. Native takes the auth headers itself, so the
 * dav URL is handed straight through.
 */
export function useVideoSource(
    driveId: string | undefined,
    resource: Pick<Resource, 'path'> | undefined,
): VideoSource | null {
    const serverUrl = useServerUrl();
    // Memoised for the same reason as the image source above: the player
    // reloads when the source's identity changes.
    return useMemo(
        () => (serverUrl && driveId && resource?.path ? (getSource(serverUrl, driveId, resource.path) ?? null) : null),
        [serverUrl, driveId, resource?.path],
    );
}

/**
 * expo-audio's AudioSource. It sends `headers` on every platform (its web
 * module fetches the bytes with them), so both halves hand the dav source
 * straight over — the same deal as useImageSource.
 */
export function useAudioSource(
    driveId: string | undefined,
    resource: Pick<Resource, 'path'> | undefined,
): AudioSource | null {
    const serverUrl = useServerUrl();
    return useMemo(
        () => (serverUrl && driveId && resource?.path ? (getSource(serverUrl, driveId, resource.path) ?? null) : null),
        [serverUrl, driveId, resource?.path],
    );
}
