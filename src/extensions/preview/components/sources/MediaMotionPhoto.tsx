import type { ComponentProps } from "react";
import { useEffect } from "react";
import { useEventListener } from "expo";
import AdwSpinner from "@/components/adw/AdwSpinner";
import { useVideoPlayer, VideoView } from "expo-video";
import { withUniwind } from "uniwind";
import MediaImage from "@/extensions/preview/components/sources/MediaImage";
import type { MediaFile } from "@/extensions/preview/components/types";
import { stillTimestampSeconds } from "@/queries/useMotionPhoto";
import GtkBox from "@/components/adw/GtkBox";

const UniwindVideoView = withUniwind(VideoView);

/**
 * Ported from web-app-preview/src/components/Sources/MediaMotionPhoto.vue: the
 * still from MediaImage with the clip over it.
 *
 * The preview screen owns the playback state, since its controls share it.
 */
export default function MediaMotionPhoto({
  driveId,
  file,
  currentImageRotation = 0,
  isPlaying,
  isLoading,
  videoUri,
  looping,
  onEnded,
}: {
  driveId: string;
  file: MediaFile;
  currentImageRotation?: number;
  isPlaying: boolean;
  isLoading: boolean;
  videoUri?: string;
  /** Opening the file plays the clip once; the controls' button loops it. */
  looping: boolean;
  onEnded: () => void;
}) {
  const player = useVideoPlayer(videoUri ?? null, (p) => {
    p.muted = true;
    const still = stillTimestampSeconds(file.resource);
    if (still !== null) p.currentTime = still;
    p.play();
  });

  useEffect(() => {
    player.loop = looping;
  }, [player, looping]);

  useEventListener(player, "playToEnd", () => {
    if (!looping) onEnded();
  });

  return (
    <MediaImage driveId={driveId} file={file} currentImageRotation={currentImageRotation}>
      {isPlaying && videoUri ? (
        <UniwindVideoView
          // uniwind's wrapper widens the player prop to an intersection with
          // the web player class. expo-video's own VideoView takes a plain
          // VideoPlayer, so derive what the wrapper wants rather than guess.
          player={player as ComponentProps<typeof UniwindVideoView>["player"]}
          accessibilityLabel={file.name}
          nativeControls={false}
          contentFit="contain"
          className="size-full"
        />
      ) : null}
      {isLoading && !isPlaying ? (
        <GtkBox className="absolute inset-0 items-center justify-center">
          <AdwSpinner />
        </GtkBox>
      ) : null}
    </MediaImage>
  );
}
