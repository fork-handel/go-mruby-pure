import GtkBox from "@/components/adw/GtkBox";
import GtkButton from "@/components/adw/GtkButton";
import GtkImage, { type IconName } from "@/components/adw/GtkImage";
import GtkLabel from "@/components/adw/GtkLabel";
import GtkSeparator from "@/components/adw/GtkSeparator";
import GtkToggleButton from "@/components/adw/GtkToggleButton";
import { cn } from "@/lib/cn";

/**
 * The reader's own controls, in the header bar's end slot -- the same
 * arrangement the preview's CanvasTools uses, and for the same reason: these
 * act on the view, not on the file, and a floating bubble over the page is
 * not an Adwaita shape. ReaderToolbar.vue's `oc-bubble-menu` is what this
 * replaces.
 */
export default function ReaderTools({
  contents,
  onToggleContents,
  fontSizePercentage,
  searchOpen,
  onToggleSearch,
  navigateLeftDisabled,
  navigateRightDisabled,
  decreaseFontSizeDisabled,
  increaseFontSizeDisabled,
  fullscreen,
  onNavigateLeft,
  onNavigateRight,
  onDecreaseFontSize,
  onResetFontSize,
  onIncreaseFontSize,
  onToggleFullscreen,
}: {
  /** The utility pane's visibility, toggled from the shared header bar. */
  contents: boolean;
  onToggleContents: () => void;
  fontSizePercentage: number;
  /** The find bar's visibility; the bar itself sits under the header. */
  searchOpen: boolean;
  onToggleSearch: () => void;
  navigateLeftDisabled: boolean;
  navigateRightDisabled: boolean;
  decreaseFontSizeDisabled: boolean;
  increaseFontSizeDisabled: boolean;
  fullscreen: boolean;
  onNavigateLeft: () => void;
  onNavigateRight: () => void;
  onDecreaseFontSize: () => void;
  onResetFontSize: () => void;
  onIncreaseFontSize: () => void;
  onToggleFullscreen: () => void;
}) {
  return (
    <GtkBox className="flex-row items-center gap-0.5">
      {/* The utility pane shares this header bar, so its toggle lives here --
          adaptive-layouts.html's "button to reveal or hide the sidebar". */}
      <GtkToggleButton
        icon="panel-left"
        checked={contents}
        accessibilityLabel={contents ? "Hide contents" : "Show contents"}
        onPress={onToggleContents}
      />

      <GtkSeparator orientation="vertical" className="mx-[5px] h-5 self-center" />

      <Tool
        label="Previous page"
        icon="chevron-left"
        disabled={navigateLeftDisabled}
        onPress={onNavigateLeft}
      />
      <Tool
        label="Next page"
        icon="chevron-right"
        disabled={navigateRightDisabled}
        onPress={onNavigateRight}
      />

      <GtkSeparator orientation="vertical" className="mx-[5px] h-5 self-center" />

      <Tool
        label="Decrease font size"
        icon="minus"
        disabled={decreaseFontSizeDisabled}
        onPress={onDecreaseFontSize}
      />
      {/* The readout resets, which is where ReaderToolbar.vue puts it too. */}
      <GtkButton
        accessibilityRole="button"
        accessibilityLabel="Reset font size"
        onPress={onResetFontSize}
        className="min-w-[44px] px-1 py-1"
      >
        <GtkLabel className="text-center tabular-nums">
          {fontSizePercentage}%
        </GtkLabel>
      </GtkButton>
      <Tool
        label="Increase font size"
        icon="plus"
        disabled={increaseFontSizeDisabled}
        onPress={onIncreaseFontSize}
      />

      <GtkSeparator orientation="vertical" className="mx-[5px] h-5 self-center" />

      <GtkToggleButton
        icon="search"
        checked={searchOpen}
        accessibilityLabel={searchOpen ? "Close search" : "Search in book"}
        onPress={onToggleSearch}
      />

      <GtkToggleButton
        icon={fullscreen ? "minimize" : "maximize"}
        checked={fullscreen}
        accessibilityLabel={fullscreen ? "Exit full screen" : "Full screen"}
        onPress={onToggleFullscreen}
      />
    </GtkBox>
  );
}

function Tool({
  label,
  icon,
  disabled,
  onPress,
}: {
  label: string;
  icon: IconName;
  disabled?: boolean;
  onPress?: () => void;
}) {
  return (
    <GtkButton
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      className={cn(
        "size-[34px] items-center justify-center",
        "",
      )}
    >
      <GtkImage name={icon} size={17} className="" />
    </GtkButton>
  );
}
