import { useEffect } from "react";
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import type { AudioMode } from "expo-audio";
import type { MediaFile } from "@/extensions/preview/components/types";
import GtkBox from "@/components/adw/GtkBox";
import GtkImage from "@/components/adw/GtkImage";
import { useAudioSource } from "@/queries/useFileSource";
import GtkLabel from "@/components/adw/GtkLabel";
import GtkButton from "@/components/adw/GtkButton";

const clock = (seconds: number) => {
  const total = Math.max(0, Math.floor(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

/**
 * Ported from web-app-preview/src/components/Sources/MediaAudio.vue.
 *
 * expo-audio is headless, so the transport here is play/pause plus
 * elapsed/duration. The artist/title shown upstream comes from
 * `resource.audio`, which this port's `Resource` doesn't carry — the file name
 * stands in.
 */
export default function MediaAudio({
  driveId,
  file,
  isAutoPlayEnabled = false,
  onEnded,
}: {
  driveId: string;
  file: MediaFile;
  isAutoPlayEnabled?: boolean;
  /** App.vue's `@ended`: auto-advances to the next track. */
  onEnded?: () => void;
}) {
  const player = useAudioPlayer(useAudioSource(driveId, file.resource));
  const status = useAudioPlayerStatus(player);

  // Without this, tapping play on an iPhone with the ringer switch off (or an
  // Android in silent mode) plays nothing.
  useEffect(() => {
    // The documented signature is Partial<AudioMode>, so a lone flag is the
    // intended call. expo-audio's web .d.ts types the parameter as a whole
    // AudioMode, contradicting its own docs, hence the assertion.
    void setAudioModeAsync({ playsInSilentMode: true } as AudioMode);
  }, []);

  useEffect(() => {
    if (isAutoPlayEnabled && status.isLoaded) player.play();
  }, [isAutoPlayEnabled, status.isLoaded]);

  useEffect(() => {
    if (status.didJustFinish) onEnded?.();
  }, [status.didJustFinish]);

  return (
    <GtkBox className="w-full max-w-xs items-center gap-2 p-4">
      <GtkImage name="music" className="" />
      <GtkLabel className="">{file.name}</GtkLabel>
      <GtkBox className="flex-row items-center gap-3">
        <GtkButton
          accessibilityRole="button"
          accessibilityLabel={status.playing ? "Pause" : "Play"}
          onPress={() => (status.playing ? player.pause() : player.play())}
          className="p-2"
        >
          <GtkImage name={status.playing ? "pause" : "play"} className="" />
        </GtkButton>
        <GtkLabel className="">
          {clock(status.currentTime)} / {clock(status.duration)}
        </GtkLabel>
      </GtkBox>
    </GtkBox>
  );
}
