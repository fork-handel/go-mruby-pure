import {useRef} from 'react';
import {Platform} from 'react-native';

import useDidMount from '@plaatfm/ui/useDidMount';

/**
 * Calls `onFiles` with the files dropped anywhere on the window (web only). The listeners are added
 * once; the latest `onFiles` is read through a ref, so a new callback each render costs nothing.
 */
export function useWindowDrop(onFiles: (files: File[]) => void) {
    const latest = useRef(onFiles);

    latest.current = onFiles;

    useDidMount(() => {
        if (Platform.OS !== 'web') return;
        const onDragOver = (event: DragEvent) => event.preventDefault();
        const onDrop = (event: DragEvent) => {
            event.preventDefault();
            const files = event.dataTransfer?.files ? Array.from(event.dataTransfer.files) : [];
            if (files.length) latest.current(files);
        };
        window.addEventListener('dragover', onDragOver);
        window.addEventListener('drop', onDrop);
        return () => {
            window.removeEventListener('dragover', onDragOver);
            window.removeEventListener('drop', onDrop);
        };
    });
}
