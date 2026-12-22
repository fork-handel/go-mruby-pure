import Hls from 'hls.js';
import {useEffect, useMemo, useRef, useState, type RefObject} from 'react';
import {getHlsSource} from '@plaatfm/core/client/useWebdavSource';
import { useExtensionBus } from "@plaatfm/extension-system/bus";
import {useVideoSource} from '@plaatfm/core/queries/useFileSource';
import type {VideoStream, VideoViewHandle} from './useVideoStream.types';
import {resumeFor} from './videoResume';
import type {Resource} from '@plaatfm/extension-system/types';


/**
 * The web half (native gets `useVideoStream.ts`): drives playback with hls.js
 * instead of the `<video src>` expo-video would set.
 *
 * expo-video's web player is a plain media element, so it has no HLS of its
 * own outside Safari and `bufferOptions` is a no-op there -- which is why the
 * buffer sizes and the resume position are configured here. Building the
 * player with a `null` source leaves the element without a `src`, so hls.js
 * owns the buffer while expo-video's play/pause/currentTime keep working:
 * both act on the same element.
 */
export function useVideoStream(
    driveId: string | undefined,
    resource: Pick<Resource, 'path' | 'etag' | 'downloadURL'> | undefined,
    viewRef: RefObject<VideoViewHandle | null>,
): VideoStream {
    const { subscribe } = useExtensionBus();
    const [serverUrl, setServerUrl] = useState<string | undefined>(undefined);
  useEffect(() => subscribe("server.changed", setServerUrl), []);
    // Set when hls.js cannot play this file -- no manifest for it, or a codec it
    // cannot remux -- and the progressive source takes over.
    const [fellBack, setFellBack] = useState(false);
    const progressive = useVideoSource(driveId, resource);

    const manifest = useMemo(
        () =>
            serverUrl && driveId && resource?.path && Hls.isSupported()
                ? getHlsSource(serverUrl, driveId, resource.path, resource.etag)
                : undefined,
        [serverUrl, driveId, resource?.path, resource?.etag],
    );

    const streaming = !!manifest && !fellBack;
    const path = resource?.path;

    // A fresh file is a fresh attempt: without this, one unpackageable video
    // would leave every later one on the progressive path.
    const previousPath = useRef(path);
    if (previousPath.current !== path) {
        previousPath.current = path;
        if (fellBack) setFellBack(false);
    }

    useEffect(() => {
        const video = viewRef.current?.nativeRef?.current;
        if (!streaming || !video || !manifest || !path) return;

        const hls = new Hls({
            // Thirty seconds ahead is hls.js's own default; the ceiling is what it
            // may grow to when the segments are small. backBufferLength is not
            // capped by default, so a long film keeps every decoded segment it has
            // played -- which is what put the GTK window at a 1.6G peak.
            maxBufferLength: 30,
            maxMaxBufferLength: 120,
            backBufferLength: 30,
            startPosition: resumeFor(path),
            xhrSetup: (xhr) => {
                for (const [name, value] of Object.entries(manifest.headers)) {
                    xhr.setRequestHeader(name, value);
                }
            },
        });

        // A manifest that is missing, slow or unparseable means the server did not
        // package this file, so there is nothing to retry -- that is the signal to
        // fall back. For the rest, startLoad and recoverMediaError are hls.js's own
        // two documented retries.
        const noManifest: string[] = [
            Hls.ErrorDetails.MANIFEST_LOAD_ERROR,
            Hls.ErrorDetails.MANIFEST_LOAD_TIMEOUT,
            Hls.ErrorDetails.MANIFEST_PARSING_ERROR,
        ];

        let retry: ReturnType<typeof setTimeout> | undefined;
        let preparingRetries = 0;

        hls.on(Hls.Events.ERROR, (_event, data) => {
            if (!data.fatal) return;
            // 425 while the server is still preparing the video, 429 when the
            // transcoder is at capacity: both mean try again shortly, not give up.
            // A manifest has to be asked for again -- startLoad only resumes segment
            // loading, and there is no level to resume until the manifest parses.
            // The grace is bounded: a server whose HLS packaging can never
            // succeed (e.g. no ffprobe in its image) answers 425 forever, and
            // retrying without limit leaves a permanently black player --
            // the progressive source (range-request playback) is the correct
            // terminal state there. Six retries at 5s is ~30s of preparation
            // grace; probing a healthy server's plan takes seconds.
            if (data.response?.code === 425 || data.response?.code === 429) {
                preparingRetries++;
                if (preparingRetries > 6) {
                    setFellBack(true);
                    return;
                }
                const again = noManifest.includes(data.details)
                    ? () => hls.loadSource(manifest.uri)
                    : () => hls.startLoad();
                retry = setTimeout(again, 5000);
                return;
            }
            if (noManifest.includes(data.details)) setFellBack(true);
            else if (data.type === Hls.ErrorTypes.NETWORK_ERROR) hls.startLoad();
            else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) hls.recoverMediaError();
            else setFellBack(true);
        });

        hls.loadSource(manifest.uri);
        hls.attachMedia(video);

        return () => {
            clearTimeout(retry);
            hls.destroy();
        };
    }, [streaming, manifest, path, viewRef]);

    // Streaming is ready as soon as the element can be rendered: hls.js needs it
    // mounted before it has anything to attach to.
    return streaming ? {source: null, ready: true} : {source: progressive, ready: !!progressive};
}
