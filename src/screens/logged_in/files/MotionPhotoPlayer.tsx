import type {ComponentProps} from 'react';
import AdwSpinner from '@plaatfm/ui/AdwSpinner';
import {Image} from 'expo-image';
import {useVideoPlayer, VideoView} from 'expo-video';
import {withUniwind} from 'uniwind';
import type {Resource} from '@plaatfm/core/client/rest/webdav';
import MotionPhotoBadge from '@/screens/logged_in/files/MotionPhotoBadge';
import {useImageSource} from '@plaatfm/core/queries/useFileSource';
import {isLivePhoto, stillTimestampSeconds} from '@plaatfm/preview-extension-motion-photo/queries/useMotionPhoto';
import GtkBox from '@plaatfm/ui/GtkBox';

const UniwindImage = withUniwind(Image);
const UniwindVideoView = withUniwind(VideoView);

/**
 * Ported from web-pkg/src/components/FilesList/MotionPhotoPlayer.vue: the
 * still, with the embedded clip played in its place.
 *
 * Playback state belongs to MotionPhotoOverlay, which also drives hover-to-play
 * — this only renders it.
 */
export default function MotionPhotoPlayer({
    driveId,
    resource,
    badgeClassName = 'top-1 right-1',
    canPlay,
    isPlaying,
    isLoading,
    videoUri,
    onToggle,
}: {
    driveId: string;
    resource: Resource;
    badgeClassName?: string;
    canPlay: boolean;
    isPlaying: boolean;
    isLoading: boolean;
    videoUri?: string;
    onToggle: () => void;
}) {
    const stillSource = useImageSource(driveId, resource);

    const player = useVideoPlayer(videoUri ?? null, (p) => {
        p.muted = true;
        p.loop = true;
        const still = stillTimestampSeconds(resource);
        if (still !== null) p.currentTime = still;
        p.play();
    });

    const kind = isLivePhoto(resource) ? 'Live Photo' : 'Motion photo';
    const label = canPlay ? `${isPlaying ? 'Pause' : 'Play'} ${kind}` : `${kind} (video not available)`;

    return (
        <GtkBox className='absolute inset-0'>
            {isPlaying && videoUri ? (
                <UniwindVideoView
                    // uniwind's wrapper widens the player prop to an intersection with
                    // the web player class. expo-video's own VideoView takes a plain
                    // VideoPlayer, so derive what the wrapper wants rather than guess.
                    player={player as ComponentProps<typeof UniwindVideoView>['player']}
                    accessibilityLabel={resource.name}
                    nativeControls={false}
                    contentFit='cover'
                    className='size-full'
                />
            ) : (
                <UniwindImage
                    source={stillSource}
                    accessibilityLabel={resource.name}
                    contentFit='cover'
                    className='size-full'
                />
            )}
            {isLoading && !isPlaying ? (
                <GtkBox className='absolute inset-0 items-center justify-center'>
                    <AdwSpinner />
                </GtkBox>
            ) : null}
            <GtkBox className={`absolute ${badgeClassName}`}>
                <MotionPhotoBadge
                    interactive={canPlay}
                    muted={!canPlay}
                    playing={isPlaying}
                    label={label}
                    onPress={onToggle}
                />
            </GtkBox>
        </GtkBox>
    );
}
