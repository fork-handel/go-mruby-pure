import {useEffect, useMemo, useRef, useState} from 'react';
import type {AudioSource} from 'expo-audio';
import type {ImageSource} from 'expo-image';
import type {VideoSource} from 'expo-video';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import {getPreviewSource, getSource} from '@plaatfm/core/client/useWebdavSource';
import {useServerUrl} from '@plaatfm/core/context/server';

export type AuthedSource = {uri: string; headers: Record<string, string>};

// Module-level cache keyed by uri (same key as the old react-query queryKey),
// with refcount so the object URL is revoked when the last consumer drops it.
const objectUrlCache = new Map<string, {url: string; refs: number}>();
const objectUrlInflight = new Map<string, Promise<string>>();

function retainObjectUrl(uri: string) {
    const entry = objectUrlCache.get(uri);
    if (entry) {
        entry.refs += 1;
        return;
    }
    objectUrlCache.set(uri, {url: '', refs: 1});
}

function releaseObjectUrl(uri: string) {
    const entry = objectUrlCache.get(uri);
    if (!entry) return;
    entry.refs -= 1;
    if (entry.refs <= 0) {
        objectUrlCache.delete(uri);
        if (entry.url) URL.revokeObjectURL(entry.url);
    }
}

/**
 * The web half of the authenticated-file source (Metro loads this instead of
 * `useFileSource.ts` when bundling for web).
 *
 * A plain `<img src>`/`<video src>` drops the `headers` and every dav-backed
 * file comes back 401, so web does what previewService.ts's
 * `fetchPreviewBlob` does: fetch the bytes with auth and hand back an object
 * URL, cached by module-level Map under the URI and revoked when the last
 * consumer unmounts. expo-image does this internally, so only the consumers
 * that can't (PdfViewer.web.tsx, expo-video's web player) come through here.
 */
export function useFileObjectUrl(authed: AuthedSource | undefined) {
    const uri = authed?.uri;
    const headersRef = useRef(authed?.headers);
    headersRef.current = authed?.headers;
    const [state, setState] = useState<{uri?: string; url?: string}>({});

    useEffect(() => {
        if (!uri) {
            return;
        }

        retainObjectUrl(uri);
        let cancelled = false;

        const cached = objectUrlCache.get(uri);
        if (cached?.url) {
            setState({uri, url: cached.url});
        } else {
            let promise = objectUrlInflight.get(uri);
            if (!promise) {
                promise = fetch(uri, {headers: headersRef.current ?? {}}).then(async (res) => {
                    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
                    return URL.createObjectURL(await res.blob());
                });
                objectUrlInflight.set(uri, promise);
            }
            promise
                .then((url) => {
                    objectUrlInflight.delete(uri);
                    const entry = objectUrlCache.get(uri);
                    if (entry) {
                        // If it was already revoked/replaced (refs dropped to 0 and recreated), keep latest.
                        if (entry.url && entry.url !== url) URL.revokeObjectURL(entry.url);
                        entry.url = url;
                    } else {
                        // No refs remain; revoke the orphaned URL.
                        URL.revokeObjectURL(url);
                        return;
                    }
                    if (!cancelled) setState({uri, url});
                })
                .catch(() => {
                    objectUrlInflight.delete(uri);
                    if (!cancelled) setState({uri, url: undefined});
                });
        }

        return () => {
            cancelled = true;
            releaseObjectUrl(uri);
        };
    }, [uri]);

    const cached = uri ? objectUrlCache.get(uri)?.url || undefined : undefined;
    return cached ?? (state.uri === uri ? state.url : undefined);
}

/** Same as the native half: expo-image sends the headers on web too. */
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
 * `expo-video`'s VideoSource.
 *
 * The web player is a `<video src>`, which ignores `headers`, so a dav URL
 * 401s. getFileUrl.ts answers that with `oc:downloadURL` -- pre-signed, so no
 * header is needed -- and hands it to the element directly. That is what lets
 * the browser range-request the file: playback starts on the first chunk and
 * seeking does not wait for the rest.
 *
 * Buffering the whole file into an object URL is the fallback, not the path:
 * a film does not start until the last byte lands, and it all sits in memory.
 * It is still right for a vault file, whose server bytes are ciphertext that
 * only the client can decrypt.
 */
export function useVideoSource(
    driveId: string | undefined,
    resource: Pick<Resource, 'path' | 'downloadURL'> | undefined,
): VideoSource | null {
    const serverUrl = useServerUrl();
    const streamable = !!resource?.downloadURL;
    const objectUrl = useFileObjectUrl(
        !streamable && serverUrl && driveId && resource?.path
            ? getSource(serverUrl, driveId, resource.path)
            : undefined,
    );

    // `oc:downloadURL` is signed per PROPFIND, so every folder refetch hands
    // back a different URL for the same file -- and a new URL is a new source
    // identity, which makes useVideoPlayer rebuild the player and restart
    // playback mid-film. MediaVideo.vue never sees this because App.vue assigns
    // `file.url` once (`if (mediaFile.url) return`) and keys the element on the
    // file id. So pin the first URL for a file and ignore later signatures.
    const pinned = useRef(resource?.downloadURL);
    pinned.current = resource?.downloadURL ?? pinned.current;

    // Keyed on the file and on whether a signed URL exists at all, never on the
    // signature itself.
    return useMemo(() => {
        if (streamable) return {uri: pinned.current!};
        return objectUrl ? {uri: objectUrl} : null;
    }, [resource?.path, streamable, objectUrl]);
}

/**
 * expo-audio's AudioSource. Its web module fetches the bytes with `headers`,
 * which means the whole track before the first note, so the pre-signed URL is
 * preferred here for the same reason video prefers it.
 */
export function useAudioSource(
    driveId: string | undefined,
    resource: Pick<Resource, 'path' | 'downloadURL'> | undefined,
): AudioSource | null {
    const serverUrl = useServerUrl();
    // Pinned per file for the same reason as the video source above: a re-signed
    // URL would otherwise restart the track.
    const streamable = !!resource?.downloadURL;
    const pinned = useRef(resource?.downloadURL);
    pinned.current = resource?.downloadURL ?? pinned.current;

    return useMemo(() => {
        if (streamable) return {uri: pinned.current!};
        return serverUrl && driveId && resource?.path ? (getSource(serverUrl, driveId, resource.path) ?? null) : null;
    }, [serverUrl, driveId, resource?.path, streamable]);
}
