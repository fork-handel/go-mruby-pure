import { View } from "react-native";
import AdwPreferencesGroup from "@plaatfm/ui/AdwPreferencesGroup";
import GtkButton from "@plaatfm/ui/GtkButton";
import GtkImage from "@plaatfm/ui/GtkImage";
import GtkLabel from "@plaatfm/ui/GtkLabel";

import { AttachmentRow } from "./AttachmentRow";

import type { TaskAttachment } from "@/client/tasks/types";

/** Attachments section (Planify Widgets/Attachments): titled boxed list with a count and an add button. */
export function Attachments({
  attachments,
  onAdd,
  onRemove,
}: {
  attachments: TaskAttachment[];
  onAdd?: () => void;
  onRemove?: (attachment: TaskAttachment) => void;
}) {
  return (
    <AdwPreferencesGroup
      title={`Attachments${
        attachments.length ? ` (${attachments.length})` : ""
      }`}
    >
      {attachments.map((attachment) => (
        <AttachmentRow
          key={attachment.id}
          attachment={attachment}
          onRemove={onRemove}
        />
      ))}
      {onAdd
        ? (
          <View className="flex-row p-2">
            <GtkButton
              variant="flat"
              accessibilityLabel="Add attachment"
              onPress={onAdd}
            >
              <GtkImage name="plus" size={16} />
              <GtkLabel>Add attachment</GtkLabel>
            </GtkButton>
          </View>
        )
        : null}
    </AdwPreferencesGroup>
  );
}
