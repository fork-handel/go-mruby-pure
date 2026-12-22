import {useMemo} from 'react';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import GtkCheckButton from '@plaatfm/ui/GtkCheckButton';
import ResourceIcon from '@/screens/logged_in/files/ResourceIcon';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkLabel from '@plaatfm/ui/GtkLabel';
import GtkButton from '@plaatfm/ui/GtkButton';

/**
 * A grid-view tile: icon/thumbnail above a centered name, styled like
 * Nautilus' grid cell (padding 6px, radius 12px, view selection colors).
 */
export default function ResourceTile({
    resource,
    driveId,
    selected,
    selectable = true,
    onPress,
    onLongPress,
    onDoubleClick,
    onToggleSelect,
}: {
    resource: Resource;
    /** Lets the icon load the server's thumbnail; see ResourceIcon.tsx. */
    driveId?: string;
    selected: boolean;
    selectable?: boolean;
    onPress: () => void;
    onLongPress: () => void;
    onDoubleClick?: () => void;
    onToggleSelect: () => void;
}) {
    // Fine-pointer (Nautilus-like): single click selects, double click opens.
    // The single tap fires immediately — it must not be held waiting for
    // double-tap failure, or every selection lags by the double-tap window.
    // On web, GtkButton's dblclick listener handles the open; on native the
    // double-tap below does.
    const tapGesture = useMemo(() => {
        if (!onDoubleClick) return undefined;
        const doubleTap = Gesture.Tap()
            .numberOfTaps(2)
            .maxDelay(300)
            .runOnJS(true)
            .onEnd((_e, success) => {
                if (success) onDoubleClick();
            });
        const singleTap = Gesture.Tap()
            .numberOfTaps(1)
            .runOnJS(true)
            .onEnd((_e, success) => {
                if (success) onPress();
            });
        return Gesture.Exclusive(doubleTap, singleTap);
    }, [onDoubleClick, onPress]);

    const tile = (
        <GtkButton
            variant='plain'
            onPress={tapGesture ? undefined : onPress}
            onDoubleClick={onDoubleClick}
            onLongPress={onLongPress}
            data-selected={selected}
            className='relative w-full flex-col items-center gap-1.5 rounded-[12px] p-1.5 hover:bg-[color-mix(in_srgb,var(--color-window-fg-color)_7%,transparent)] active:bg-[color-mix(in_srgb,var(--color-window-fg-color)_16%,transparent)] data-[selected=true]:bg-[color-mix(in_srgb,var(--color-accent-bg-color)_25%,transparent)]'
        >
            {selectable ? (
                <GtkBox className='absolute left-1 top-1 z-10'>
                    <GtkCheckButton
                        passive
                        checked={selected}
                        label={`Select ${resource.name}`}
                        className='m-0 p-0.5'
                    />
                </GtkBox>
            ) : null}

            <GtkBox className='size-24 items-center justify-center overflow-hidden rounded-lg'>
                <ResourceIcon resource={resource} size='size-16' driveId={driveId} fill />
            </GtkBox>

            <GtkLabel
                numberOfLines={3}
                ellipsizeMode='middle'
                className='w-full text-center text-[13px] leading-tight text-window-fg-color'
            >
                {resource.name}
            </GtkLabel>
        </GtkButton>
    );

    return tapGesture ? <GestureDetector gesture={tapGesture}>{tile}</GestureDetector> : tile;
}
