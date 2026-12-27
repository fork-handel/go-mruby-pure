import { useEffect, useRef, type ComponentProps } from "react";
import AdwSpinner from "@plaatfm/ui/AdwSpinner";
import { useVideoPlayer, VideoView } from "expo-video";
import { withUniwind } from "uniwind";
import type { MediaFile } from "@plaatfm/extension-system";
import GtkBox from "@plaatfm/ui/GtkBox";
import { useVideoStream } from "../queries/useVideoStream";
import type { VideoViewHandle } from "../queries/useVideoStream.types";
import { rememberPosition, resumeFor } from "../queries/videoResume";

const UniwindVideoView = withUniwind(VideoView);

/** Ported from web-app-preview/src/components/Sources/MediaVideo.vue. */
export default function MediaVideo({
  driveId,
  file,
  isAutoPlayEnabled = false,
}: {
  driveId: string;
  file: MediaFile;
  isAutoPlayEnabled?: boolean;
}) {
  // MediaVideo.vue remaps `video/quicktime` to `video/mp4` because a
  // `<source type>` makes the browser refuse the file before fetching it.
  // Nothing to remap here: expo-video sets `src` on the element, which has no
  // such pre-filter -- the browser reads the server's Content-Type instead.
  const viewRef = useRef<VideoViewHandle | null>(null);
  // HLS where the server can package it, the progressive file otherwise. The
  // source is null on web whenever hls.js is driving the element, so `ready`
  // rather than the source is what decides between the view and the spinner.
  const { source: videoSource, ready } = useVideoStream(driveId, file.resource, viewRef);

  // `<video :autoplay>` and nothing else upstream: autoplay starts it once.
  // Setting `loop` from the same flag made every auto-played video repeat
  // forever, which is not what the prop means.
  const player = useVideoPlayer(videoSource, (p) => {
    if (isAutoPlayEnabled) p.play();
  });

  // Resume where this file was left. Driven off the player rather than off
  // hls.js so both halves behave the same; hls.js is told the same position
  // separately, so its first segment request is the right one instead of a
  // fetch from zero followed by a seek.
  const path = file.resource.path;
  useEffect(() => {
    if (!player) return;
    const at = resumeFor(path);
    if (at > 0) player.currentTime = at;

    player.timeUpdateEventInterval = 1;
    const subscription = player.addListener("timeUpdate", ({ currentTime }) => {
      rememberPosition(path, currentTime, player.duration);
    });
    return () => subscription.remove();
  }, [player, path]);

  if (!ready) {
    return (
      <GtkBox className="size-full items-center justify-center">
        <AdwSpinner />
      </GtkBox>
    );
  }

  return (
    <UniwindVideoView
      // Cast for the same reason as `player` below: the wrapper's ref type is
      // the native VideoView class, and on web the handle is the <video>.
      ref={viewRef as ComponentProps<typeof UniwindVideoView>["ref"]}
      // uniwind's wrapper widens the player prop to an intersection with
      // the web player class. expo-video's own VideoView takes a plain
      // VideoPlayer, so derive what the wrapper wants rather than guess.
      player={player as ComponentProps<typeof UniwindVideoView>["player"]}
      accessibilityLabel={file.name}
      nativeControls
      contentFit="contain"
      fullscreenOptions={{ enable: true }}
      allowsPictureInPicture
      className="size-full"
    />
  );
}
