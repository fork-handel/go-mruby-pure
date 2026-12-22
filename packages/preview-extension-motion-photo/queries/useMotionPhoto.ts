import {useCallback, useEffect, useState} from 'react';
import {canPlayMotionPhoto} from '@plaatfm/core/client/rest/motionPhoto';
import { useExtensionBus } from "@plaatfm/extension-system/bus";
import NetworkManager from '@plaatfm/core/managers/network_manager';
import {revokeVideoBytesUri, videoBytesUri} from '@plaatfm/core/queries/videoBytesUri';
import type {Resource} from '@plaatfm/extension-system/types';


export {
    isLivePhoto,
    isMotionOrLivePhoto,
    isMotionPhoto,
    stillTimestampSeconds,
} from '@plaatfm/core/client/rest/motionPhoto';

// Cached by resource id (staleTime: Infinity) so a hover and a tap don't fetch
// the clip twice. Entries are revoked and dropped when the resource changes or
// the hook unmounts, same as the previous react-query gc + cleanup.
const cache = new Map<string, string>();

/**
 * Ported from web-pkg/src/composables/motionPhoto/useMotionPhotoPlayback.ts:
 * the playback state of one motion or live photo. `play` starts the fetch
 * (the rest client's motionPhoto mixin decides whether that is a ranged read
 * of the still or a search for the paired video); the uri arrives once the
 * clip is on hand and the caller renders a player for it.
 */
export function useMotionPhoto(driveId: string | undefined, resource: Resource | undefined) {
    const { subscribe } = useExtensionBus();
    const [serverUrl, setServerUrl] = useState<string | undefined>(undefined);
    useEffect(() => subscribe("server.changed", setServerUrl), []);
    const [isPlaying, setIsPlaying] = useState(false);
    const [uri, setUri] = useState<string>();
    const [isFetching, setIsFetching] = useState(false);
    const canPlay = canPlayMotionPhoto(resource);
    const resourceId = resource?.id ?? '';

    // A different photo stops playback and drops the clip of the previous one.
    useEffect(() => {
        setIsPlaying(false);
        setUri(undefined);
        setIsFetching(false);
        return () => {
            const cached = cache.get(resourceId);
            if (cached) {
                revokeVideoBytesUri(cached);
                cache.delete(resourceId);
            }
        };
    }, [resourceId]);

    useEffect(() => {
        if (!isPlaying || !canPlay || !serverUrl || !driveId || !resource) {
            return;
        }
        const cached = cache.get(resource.id);
        if (cached) {
            setUri(cached);
            return;
        }
        let cancelled = false;
        setIsFetching(true);
        NetworkManager.getClient(serverUrl)
            .motionPhotoVideoBytes(driveId, resource)
            .then(async (bytes) => {
                const next = await videoBytesUri(resource.id, bytes);
                if (cancelled) {
                    revokeVideoBytesUri(next);
                    return;
                }
                cache.set(resource.id, next);
                setUri(next);
            })
            .catch(() => {
                if (!cancelled) {
                    setIsPlaying(false);
                    setUri(undefined);
                }
            })
            .finally(() => {
                if (!cancelled) setIsFetching(false);
            });
        return () => {
            cancelled = true;
        };
    }, [isPlaying, canPlay, serverUrl, driveId, resourceId]);

    // Stable, so a consumer can hang an effect or a listener off them.
    const play = useCallback(() => setIsPlaying(true), []);
    const stop = useCallback(() => setIsPlaying(false), []);
    const toggle = useCallback(() => setIsPlaying((playing) => !playing), []);

    return {
        canPlay,
        isPlaying: isPlaying && !!uri,
        isLoading: isPlaying && isFetching,
        uri,
        play,
        stop,
        toggle,
    };
}
