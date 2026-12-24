import { View } from "react-native";
import GtkButton from "@plaatfm/ui/GtkButton";
import GtkImage from "@plaatfm/ui/GtkImage";
import GtkLabel from "@plaatfm/ui/GtkLabel";

/** Multi-select action bar (Planify Widgets/MultiSelectToolbar): count plus complete/pin/labels/delete/cancel actions. */
export function MultiSelectToolbar({
  count,
  onComplete,
  onPin,
  onLabels,
  onDelete,
  onCancel,
}: {
  count: number;
  onComplete?: () => void;
  onPin?: () => void;
  onLabels?: () => void;
  onDelete?: () => void;
  onCancel?: () => void;
}) {
  return (
    <View className="flex-row items-center gap-2 p-2">
      <GtkLabel>{count} selected</GtkLabel>
      {onComplete
        ? (
          <GtkButton
            variant="flat"
            accessibilityLabel="Complete selected"
            onPress={onComplete}
          >
            <GtkImage name="check" size={16} />
          </GtkButton>
        )
        : null}
      {onPin
        ? (
          <GtkButton
            variant="flat"
            accessibilityLabel="Pin selected"
            onPress={onPin}
          >
            <GtkImage name="pin" size={16} />
          </GtkButton>
        )
        : null}
      {onLabels
        ? (
          <GtkButton
            variant="flat"
            accessibilityLabel="Label selected"
            onPress={onLabels}
          >
            <GtkImage name="tag" size={16} />
          </GtkButton>
        )
        : null}
      {onDelete
        ? (
          <GtkButton
            variant="flat"
            accessibilityLabel="Delete selected"
            onPress={onDelete}
          >
            <GtkImage name="trash-2" size={16} />
          </GtkButton>
        )
        : null}
      {onCancel
        ? (
          <GtkButton
            variant="flat"
            accessibilityLabel="Cancel selection"
            onPress={onCancel}
          >
            <GtkImage name="x" size={16} />
          </GtkButton>
        )
        : null}
    </View>
  );
}
