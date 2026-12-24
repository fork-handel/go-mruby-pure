import GtkButton from "@plaatfm/ui/GtkButton";
import GtkLabel from "@plaatfm/ui/GtkLabel";

interface ActionButtonProps {
  label: string;
  onPress: () => void;
  primary?: boolean;
}

/** A labelled button of an app's header bar; the one that does the app's main thing is the suggested one. */
export function ActionButton(
  { label, onPress, primary = false }: ActionButtonProps,
) {
  return (
    <GtkButton
      variant={primary ? "suggested-action" : "default"}
      onPress={onPress}
    >
      <GtkLabel>{label}</GtkLabel>
    </GtkButton>
  );
}
