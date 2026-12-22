import {useEffect, useState} from 'react';
import {Platform} from 'react-native';
import GtkBox from '@plaatfm/ui/GtkBox';

/**
 * Ported from web-app-files/src/components/DropZone.vue. The Vue version
 * listens to a shared `eventBus` ('drag-over' / 'drag-out' / 'drop') that some
 * other component emits on — no such event bus exists in this codebase, and
 * drag-and-drop is a web-only concept, so this listens to the window's native
 * `dragover`/`dragleave`/`drop` events directly instead. Purely the overlay:
 * it doesn't read the dropped files (Vue's version doesn't either — that's
 * Uppy's own drop plugin elsewhere).
 *
 * Native: drag-and-drop from the OS isn't a thing RN exposes, so this renders
 * nothing there — guarded by Platform.OS, per the task.
 */
export default function DropZone() {
    const [active, setActive] = useState(false);

    useEffect(() => {
        if (Platform.OS !== 'web') return;

        function onDragOver(e: DragEvent) {
            if ((e.dataTransfer?.types || []).includes('Files')) setActive(true);
        }
        function onDragLeave() {
            setActive(false);
        }
        function onDrop() {
            setActive(false);
        }

        window.addEventListener('dragover', onDragOver);
        window.addEventListener('dragleave', onDragLeave);
        window.addEventListener('drop', onDrop);
        return () => {
            window.removeEventListener('dragover', onDragOver);
            window.removeEventListener('dragleave', onDragLeave);
            window.removeEventListener('drop', onDrop);
        };
    }, []);

    if (Platform.OS !== 'web' || !active) return null;

    return <GtkBox pointerEvents='none' className='absolute inset-0 z-90 border-2 border-dashed' />;
}
