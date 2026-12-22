import {Image} from 'expo-image';
import {withUniwind} from 'uniwind';
import ResourceIcon from '@/screens/logged_in/files/ResourceIcon';
import MotionPhotoOverlay from '@/screens/logged_in/files/MotionPhotoOverlay';
import type {MediaFile} from '@plaatfm/extension-system';
import {usePreviewSource} from '@plaatfm/core/queries/usePreviewSource';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';
import {cn} from '@plaatfm/ui/cn';

const UniwindImage = withUniwind(Image);

/** 4:3, at the size Papers gives a page in its thumbnail sidebar. */
export const TILE_WIDTH = 128;
export const TILE_HEIGHT = 96;
/** `gridview > child` padding, which is where the selection is painted. */
export const TILE_PADDING = 6;
export const CELL_HEIGHT = TILE_HEIGHT + TILE_PADDING * 2;

/**
 * One frame of the strip, built the way Adwaita builds a thumbnail rail --
 * Papers' sidebar (shell/resources/papers.css) is the reference:
 *
 *   pps-sidebar-thumbnails child.activatable picture {
 *     border: 1px solid var(--shade-color); border-radius: 6px;
 *   }
 *   pps-sidebar-thumbnails.columns-2 gridview > child { padding: 8px 8px 6px; }
 *
 * So the picture is never ringed. It carries a 1px hairline frame at all
 * times, and the *cell around it* is padded; selecting one fills that padding
 * with `$view_selected_color` -- accent at 25% -- exactly as Adwaita paints
 * any selected view row. A fill also survives a fractional-scaled display,
 * where the 2px ring this had was drawn as a 1.2px thread.
 */
export default function FilmstripItem({
    driveId,
    item,
    isActive,
    onSelect,
}: {
    driveId: string;
    item: MediaFile;
    isActive: boolean;
    onSelect: () => void;
}) {
    // PhotoRoll.vue: `fit` at ImageDimension.Small, so the strip shows whole
    // frames rather than centre-crops of them. No driveId without a preview: the request would never be made, but the
    // queue slot would still be held until it timed out, with every other tile
    // waiting behind it.
    const {source: thumbnail, onSettled} = usePreviewSource(
        item.resource.hasPreview ? driveId : undefined,
        item.resource,
        {width: 320, height: 320, processor: 'fit'},
    );

    return (
        <GtkButton
            accessibilityRole='button'
            accessibilityLabel={item.name}
            accessibilityState={{selected: isActive}}
            aria-selected={isActive}
            onPress={onSelect}
            style={{padding: TILE_PADDING}}
            className={cn('shrink-0', isActive ? '' : '')}
        >
            <GtkBox style={{width: TILE_WIDTH, height: TILE_HEIGHT}} className='overflow-hidden border'>
                {/* The wrapper is auto-sized, so the image inside has to be told to
            fill it -- `size-full` against an auto-height box measures 0,
            which is what left every frame blank. */}
                <MotionPhotoOverlay driveId={driveId} resource={item.resource} className='size-full'>
                    {thumbnail ? (
                        <UniwindImage
                            source={thumbnail}
                            accessibilityLabel={item.name}
                            contentFit='cover'
                            transition={100}
                            onLoadEnd={onSettled}
                            className='size-full'
                        />
                    ) : (
                        <GtkBox className='size-full items-center justify-center'>
                            <ResourceIcon resource={item.resource} size='size-7' />
                        </GtkBox>
                    )}
                </MotionPhotoOverlay>
            </GtkBox>
        </GtkButton>
    );
}
