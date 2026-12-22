import {useEffect, useRef, type ReactNode} from 'react';
import {Platform} from 'react-native';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import MotionPhotoPlayer from '@/screens/logged_in/files/MotionPhotoPlayer';
import {isMotionOrLivePhoto, useMotionPhoto} from '@plaatfm/preview-extension-motion-photo/queries/useMotionPhoto';
import GtkBox from '@plaatfm/ui/GtkBox';
import GtkButton from '@plaatfm/ui/GtkButton';
import {cn} from '@plaatfm/ui/cn';

/** web-pkg's HOVER_INTENT_DELAY_MS: sweeping a list must not fetch per item. */
const HOVER_INTENT_DELAY_MS = 150;

/**
 * Ported from web-pkg/src/components/FilesList/MotionPhotoOverlay.vue: wraps a
 * thumbnail and, for a motion or live photo, plays the clip over it.
 *
 * Hover-to-play only happens where there's a pointer: react-native-web maps
 * onHoverIn/onHoverOut to mouseenter/mouseleave and they never fire on a
 * touchscreen, which is what Vue's `(hover: hover)` query decides. A tap there
 * opens the resource, so the badge stays the only way to start playback.
 */
export default function MotionPhotoOverlay({
    driveId,
    resource,
    badgeClassName,
    className,
    children,
}: {
    driveId: string;
    resource: Resource;
    badgeClassName?: string;
    /**
     * The wrapper is auto-sized, so a child sized `size-full` measures 0 against
     * it. A caller that fills a fixed slot passes `size-full` here too.
     */
    className?: string;
    children: ReactNode;
}) {
    const playable = isMotionOrLivePhoto(resource);
    const {canPlay, isPlaying, isLoading, uri, play, stop, toggle} = useMotionPhoto(
        driveId,
        playable ? resource : undefined,
    );
    const hoverTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

    useEffect(() => () => clearTimeout(hoverTimer.current), []);

    if (!playable) return <GtkBox className={cn('relative', className)}>{children}</GtkBox>;

    return (
        <GtkButton
            onHoverIn={
                Platform.OS === 'web'
                    ? () => {
                          clearTimeout(hoverTimer.current);
                          hoverTimer.current = setTimeout(play, HOVER_INTENT_DELAY_MS);
                      }
                    : undefined
            }
            onHoverOut={
                Platform.OS === 'web'
                    ? () => {
                          clearTimeout(hoverTimer.current);
                          stop();
                      }
                    : undefined
            }
            className={cn('relative', className)}
        >
            {children}
            <MotionPhotoPlayer
                driveId={driveId}
                resource={resource}
                badgeClassName={badgeClassName}
                canPlay={canPlay}
                isPlaying={isPlaying}
                isLoading={isLoading}
                videoUri={uri}
                onToggle={toggle}
            />
        </GtkButton>
    );
}
