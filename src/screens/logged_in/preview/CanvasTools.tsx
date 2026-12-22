import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';
import GtkImage, {type IconName} from '@plaatfm/ui/GtkImage';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkSeparator from '@plaatfm/ui/GtkSeparator';
import GtkToggleButton from '@plaatfm/ui/GtkToggleButton';
import {cn} from '@plaatfm/ui/cn';

/**
 * The canvas's own controls, in the header bar's end slot: what this view can
 * do to the picture, as against what the file actions do to the file. A
 * floating bubble over the image is not an Adwaita shape.
 */
export default function CanvasTools({
    zoom,
    onZoomIn,
    onZoomOut,
    onRotateLeft,
    onRotateRight,
    onReset,
    fullscreen,
    onToggleFullscreen,
    photoRoll,
    onTogglePhotoRoll,
    showImageControls,
    showMotionControl,
    isMotionPlaying,
    onToggleMotion,
}: {
    zoom: number;
    onZoomIn: () => void;
    onZoomOut: () => void;
    /** MediaControls.vue's `setRotationLeft` / `setRotationRight`. */
    onRotateLeft: () => void;
    onRotateRight: () => void;
    /** `resetImage`: rotation back to 0 and the canvas back to fit. */
    onReset: () => void;
    fullscreen: boolean;
    onToggleFullscreen: () => void;
    /** `togglePhotoRoll`: the strip is a view option, not a fixture. */
    photoRoll: boolean;
    onTogglePhotoRoll: () => void;
    showImageControls?: boolean;
    showMotionControl?: boolean;
    isMotionPlaying?: boolean;
    onToggleMotion?: () => void;
}) {
    return (
        <GtkBox className='flex-row items-center gap-0.5'>
            {showImageControls ? (
                <>
                    <Tool label='Shrink the image (Shift + mouse wheel)' icon='zoom-out' onPress={onZoomOut} />
                    <GtkLabel className='min-w-[44px] text-center tabular-nums'>{Math.round(zoom * 100)}%</GtkLabel>
                    <Tool label='Enlarge the image (Shift + mouse wheel)' icon='zoom-in' onPress={onZoomIn} />
                    <GtkSeparator orientation='vertical' className='mx-[5px] h-5 self-center' />
                    <Tool label='Rotate the image 90 degrees to the left' icon='rotate-ccw' onPress={onRotateLeft} />
                    <Tool label='Rotate the image 90 degrees to the right' icon='rotate-cw' onPress={onRotateRight} />
                    <Tool label='Reset' icon='undo-2' onPress={onReset} />
                    <GtkSeparator orientation='vertical' className='mx-[5px] h-5 self-center' />
                </>
            ) : null}

            {showMotionControl ? (
                <Tool
                    label={isMotionPlaying ? 'Pause motion photo' : 'Play motion photo'}
                    icon={isMotionPlaying ? 'pause' : 'play'}
                    onPress={onToggleMotion}
                />
            ) : null}

            <GtkToggleButton
                icon='panel-bottom'
                checked={photoRoll}
                accessibilityLabel={photoRoll ? 'Hide photo roll' : 'Show photo roll'}
                onPress={onTogglePhotoRoll}
            />
            <GtkToggleButton
                icon={fullscreen ? 'minimize' : 'maximize'}
                checked={fullscreen}
                accessibilityLabel={fullscreen ? 'Exit full screen' : 'Full screen'}
                onPress={onToggleFullscreen}
            />
        </GtkBox>
    );
}

function Tool({label, icon, onPress}: {label: string; icon: IconName; onPress?: () => void}) {
    return (
        <GtkButton
            accessibilityRole='button'
            accessibilityLabel={label}
            onPress={onPress}
            className={cn('size-[34px] items-center justify-center', '')}
        >
            <GtkImage name={icon} size={17} className='' />
        </GtkButton>
    );
}
