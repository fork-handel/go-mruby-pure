import {useEffect, useRef, useState} from 'react';
import type {ImageSource} from 'expo-image';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import {createQueue} from '@plaatfm/core/lib/queue';
import {useImageSource} from '@plaatfm/core/queries/useFileSource';

/**
 * Four previews in flight at a time, as upstream's `useLoadPreview` has it
 * (`new PQueue({ concurrency: 4 })`). Without a cap, opening a folder of
 * images asks the server for every visible row at once; the thumbnailer
 * serialises them anyway, so the only thing the extra requests buy is a pile
 * of sockets and a longer wait for the first picture.
 *
 * Module-level on purpose: the cap is the server's, so every list, tile,
 * filmstrip and details pane on screen shares the one queue.
 */
const queue = createQueue(4);

/**
 * A slot is held from the moment the image gets its source until it reports
 * back. expo-image is doing the fetching, so there is nothing here to abort --
 * dropping the source is what cancels it, and that is what unmounting does.
 *
 * An image that never reports back would hold its slot forever and stall
 * every preview behind it, so a slot also ages out. The image keeps loading;
 * it just stops being counted.
 */
const SLOT_TIMEOUT_MS = 15_000;

export function usePreviewSource(
    driveId: string | undefined,
    resource: Pick<Resource, 'path' | 'etag'> | undefined,
    dimensions?: {width: number; height: number; processor?: 'fit' | 'thumbnail'},
): {source: ImageSource | undefined; onSettled: () => void} {
    const source = useImageSource(driveId, resource, dimensions);
    const [turn, setTurn] = useState(false);
    const release = useRef<(() => void) | null>(null);

    useEffect(() => {
        if (!source) return;

        setTurn(false);

        let timer: ReturnType<typeof setTimeout> | undefined;
        const slot = queue.acquire(() => {
            setTurn(true);
            timer = setTimeout(() => release.current?.(), SLOT_TIMEOUT_MS);
        });

        release.current = () => {
            clearTimeout(timer);
            release.current = null;
            slot();
        };

        return () => release.current?.();
    }, [source]);

    return {
        source: turn ? source : undefined,
        // Wired to the image's own load/error callback: the slot belongs to the
        // request, not to the component, so the next one starts as soon as this
        // one lands rather than when the row scrolls away.
        onSettled: () => release.current?.(),
    };
}
