import {useEffect, useRef, useState} from 'react';
import type {RefObject} from 'react';
import {getHlsSource} from '@plaatfm/core/client/useWebdavSource';
import { useServerUrl } from "@plaatfm/core/context/server";
import {useVideoSource} from '@plaatfm/core/queries/useFileSource';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import type {VideoStream, VideoViewHandle} from './useVideoStream.types';
import type {Resource} from '@plaatfm/extension-system/types';


// One HEAD probe per file, cached on the same key as the old react-query query.
const manifestCache = new Map<string, boolean>();
const manifestInflight = new Map<string, Promise<boolean>>();

/**
 * The native half (web gets `useVideoStream.web.ts`): AVPlayer and Media3 both
 * speak HLS, so there is no hls.js here — the manifest URL goes straight to
 * expo-video with `contentType: "hls"`, which is what makes iOS expose the
 * video tracks for a URL that does not end in `.m3u8`.
 *
 * Unlike the web half, nothing here sees a load error in time to switch
 * sources, so whether the server can package this file is settled up front
 * with a request for the manifest. One per file, cached on its etag.
 */
export function useVideoStream(
    driveId: string | undefined,
    resource: Pick<Resource, 'path' | 'etag' | 'downloadURL'> | undefined,
    _viewRef: RefObject<VideoViewHandle | null>,
): VideoStream {
  const serverUrl = useServerUrl();
    const progressive = useVideoSource(driveId, resource);
    const manifest =
        serverUrl && driveId && resource?.path
            ? getHlsSource(serverUrl, driveId, resource.path, resource.etag)
            : undefined;
    const manifestRef = useRef(manifest);
    manifestRef.current = manifest;
    const key = manifest ? `hls-manifest:${serverUrl}:${resource?.path}:${resource?.etag ?? ''}` : undefined;
    const [state, setState] = useState<{key?: string; ok?: boolean}>({});

    useEffect(() => {
        const current = manifestRef.current;
        if (!current || !key) {
            return;
        }

        const cached = manifestCache.get(key);
        if (cached !== undefined) {
            setState({key, ok: cached});
            return;
        }

        let cancelled = false;
        let promise = manifestInflight.get(key);
        if (!promise) {
            promise = Promise.resolve().then(async () => {
                try {
                    const client = NetworkManager.getClient(serverUrl!);
                    const res = await (client as any).doFetchWithTracking(current.uri, {method: 'head', headers: current.headers}, false);
                    return Boolean((res as any)?.ok ?? true);
                } catch {
                    return false;
                }
            });
            manifestInflight.set(key, promise);
        }
        promise.then((ok) => {
            manifestInflight.delete(key);
            manifestCache.set(key, ok);
            if (!cancelled) setState({key, ok});
        });
        return () => {
            cancelled = true;
        };
    }, [key]);

    const cached = key ? manifestCache.get(key) : undefined;
    const packaged = cached ?? (state.key === key ? state.ok : undefined);

    if (!packaged || !manifest) return {source: progressive, ready: !!progressive};
    return {
        source: {uri: manifest.uri, headers: manifest.headers, contentType: 'hls'},
        ready: true,
    };
}
