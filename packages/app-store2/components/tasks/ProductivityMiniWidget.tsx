import GtkButton from "@plaatfm/ui/GtkButton";
import GtkLabel from "@plaatfm/ui/GtkLabel";

/** Daily-goal summary button (Planify Widgets/ProductivityMiniWidget): "x of y done today"; press opens the full report. */
export function ProductivityMiniWidget(
  { done, total, onPress }: {
    done: number;
    total: number;
    onPress?: () => void;
  },
) {
  return (
    <GtkButton variant="flat" accessibilityLabel="Daily goal" onPress={onPress}>
      <GtkLabel>{`Daily Goal · ${done}/${total} done today`}</GtkLabel>
    </GtkButton>
  );
}
