import GtkButton from "@plaatfm/ui/GtkButton";
import GtkImage from "@plaatfm/ui/GtkImage";

/** Floating quick-add button (Planify Widgets/MagicButton): the big plus that opens Quick Add. */
export function MagicButton({ onPress }: { onPress?: () => void }) {
  return (
    <GtkButton
      variant="suggested-action"
      accessibilityLabel="Add task"
      onPress={onPress}
    >
      <GtkImage name="plus" size={20} />
    </GtkButton>
  );
}
