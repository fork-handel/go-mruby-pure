import type {Resource} from '@plaatfm/core/client/rest/webdav';
import ResourceIcon from '@/screens/logged_in/files/ResourceIcon';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';

/**
 * Ported from web-pkg/src/components/FilesList/ResourceGhostElement.vue: web
 * mounts this off-screen and hands its DOM node to `DataTransfer.setDragImage`
 * as the custom drag image while dragging a resource selection.
 *
 * React Native has no drag-and-drop API (no `dragstart`/`setDragImage`
 * equivalent), so there is nothing to wire this into yet — it is purely
 * presentational, a stacked-icon "N items" preview that a future
 * drag-and-drop implementation (e.g. react-native-gesture-handler's
 * long-press + pan) can render under the finger as its own preview node.
 */
export default function ResourceGhostElement({previewItems}: {previewItems: Resource[]}) {
    const layerCount = Math.min(previewItems.length, 3);
    const showSecondLayer = layerCount > 1;
    const showThirdLayer = layerCount > 2;
    const itemCount = previewItems.length;

    if (previewItems.length === 0) return null;

    return (
        <GtkBox className='pl-4 pt-1'>
            <GtkBox className='relative'>
                {showThirdLayer ? <GtkBox className='absolute -right-1.5 -bottom-1.5 left-1.5 top-1.5 -z-20' /> : null}
                {showSecondLayer ? <GtkBox className='absolute -right-1 -bottom-1 left-1 top-1 -z-10' /> : null}
                <GtkBox className='p-1'>
                    <ResourceIcon resource={previewItems[0]} />
                </GtkBox>
            </GtkBox>
            <GtkBox className='absolute -right-2 -top-0.5 h-4 min-w-4 items-center justify-center px-1'>
                <GtkLabel className='text-center'>{itemCount}</GtkLabel>
            </GtkBox>
        </GtkBox>
    );
}
