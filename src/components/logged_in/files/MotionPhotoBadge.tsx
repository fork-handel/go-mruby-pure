import GtkBox from '@plaatfm/ui/GtkBox';
import GtkImage, {type IconName} from '@plaatfm/ui/GtkImage';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * Ported from web-pkg/src/components/FilesList/MotionPhotoBadge.vue: the
 * small play/pause glyph overlaid on a motion photo's thumbnail.
 *
 * Dropped vs. Vue: the loading spin animation (`motion-photo-badge-glyph--loading`,
 * a CSS keyframe on an inline SVG's inner `<g>`) — no equivalent without an
 * SVG/animation dependency, so `loading` just renders the same glyph.
 */
export default function MotionPhotoBadge({
    interactive = false,
    muted = false,
    playing = false,
    label = 'Motion photo',
    onPress,
}: {
    /** Renders as a Pressable (tappable) instead of a plain badge. */
    interactive?: boolean;
    muted?: boolean;
    playing?: boolean;
    label?: string;
    onPress?: () => void;
}) {
    const glyph: IconName = playing ? 'pause-circle' : 'play-circle';

    if (interactive) {
        return (
            <GtkButton
                accessibilityRole='button'
                accessibilityLabel={label}
                onPress={onPress}
                className={`size-6 items-center justify-center rounded-full/60 ${muted ? '' : ''}`}
            >
                <GtkImage name={glyph} className='' />
            </GtkButton>
        );
    }

    return (
        <GtkBox
            accessibilityRole='image'
            accessibilityLabel={label}
            className={`size-6 items-center justify-center rounded-full/60 ${muted ? '' : ''}`}
        >
            <GtkImage name={glyph} className='' />
        </GtkBox>
    );
}
