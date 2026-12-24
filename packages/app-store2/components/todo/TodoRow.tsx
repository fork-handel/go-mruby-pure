import AdwActionRow from "@plaatfm/ui/AdwActionRow";
import GtkButton from "@plaatfm/ui/GtkButton";
import GtkCheckButton from "@plaatfm/ui/GtkCheckButton";
import GtkLabel from "@plaatfm/ui/GtkLabel";

import type { Item } from "@/lib/todo/storage";

interface TodoRowProps {
  item: Item;
  onToggle: () => void;
  onRemove: () => void;
}

export function TodoRow({ item, onToggle, onRemove }: TodoRowProps) {
  return (
    <AdwActionRow
      title={item.text}
      className={item.done ? "opacity-50" : undefined}
      prefix={
        <GtkCheckButton
          checked={item.done}
          label={`Done: ${item.text}`}
          onPress={onToggle}
        />
      }
      suffix={
        <GtkButton
          variant="destructive-action"
          accessibilityLabel={`Remove ${item.text}`}
          onPress={onRemove}
        >
          <GtkLabel>Remove</GtkLabel>
        </GtkButton>
      }
    />
  );
}
