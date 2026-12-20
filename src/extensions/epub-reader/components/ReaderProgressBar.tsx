import { useState } from "react";
import { type GestureResponderEvent } from "react-native";
import GtkBox from "@/components/adw/GtkBox";
import GtkLabel from "@/components/adw/GtkLabel";
import GtkButton from "@/components/adw/GtkButton";

/**
 * Ported from web-app-epub-reader/src/components/ReaderProgressBar.vue.
 * react-native has no `<input type="range">` and no slider dependency is
 * installed, so this is a tap-to-seek bar: `Pressable`'s `onPress` gives the
 * tap's x offset, which is turned into a percentage using the bar's measured
 * width. Drag-to-seek (the Vue version's live thumb drag) isn't possible
 * without a pan-responder-driven thumb; add one if that's needed later.
 */
export default function ReaderProgressBar({
  readingProgressPercent,
  enabled,
  onSeek,
}: {
  readingProgressPercent: number | null;
  enabled: boolean;
  onSeek: (value: number) => void;
}) {
  const [width, setWidth] = useState(0);

  const percent = readingProgressPercent ?? 0;
  const label = readingProgressPercent !== null ? `${Math.round(readingProgressPercent)}%` : "--";

  function handlePress(event: GestureResponderEvent) {
    if (!enabled || width <= 0) return;
    const x = event.nativeEvent.locationX;
    const value = Math.max(0, Math.min(100, (x / width) * 100));
    onSeek(value);
  }

  return (
    <GtkBox className="flex-row items-center gap-2 px-3 pb-3 pt-1">
      <GtkButton
        disabled={!enabled}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onPress={handlePress}
        accessibilityRole="adjustable"
        accessibilityLabel="Reading progress"
        className={`h-1.5 flex-1 justify-center rounded-sm bg-role-surface-container-high ${
          enabled ? "" : ""
        }`}
      >
        <GtkBox
          className="h-1.5"
          style={{ width: `${enabled ? percent : 0}%` }}
        />
      </GtkButton>
      <GtkLabel className="min-w-14 text-right">{label}</GtkLabel>
    </GtkBox>
  );
}
