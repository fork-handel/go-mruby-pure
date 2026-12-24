import {
  Children,
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useRef,
} from "react";
import AdwPreferencesGroup from "@plaatfm/ui/AdwPreferencesGroup";
import DialogEntry, {
  type DialogEntryProps,
} from "@/components/dialogs/DialogEntry";

/**
 * Where a dialog's fields go: DialogEntry rows in one boxed list. Enter on a field moves to the
 * next one, and Enter on the last one submits.
 */
export default function DialogFields(
  { onSubmit, children }: { onSubmit: () => void; children: ReactNode },
) {
  const refs = useRef<({ focus: () => void } | null)[]>([]);
  const items = Children.toArray(children);
  const isEntry = (item: ReactNode): item is ReactElement<DialogEntryProps> =>
    isValidElement(item) && item.type === DialogEntry;
  const entryIndexes = items.flatMap((
    item,
    index,
  ) => (isEntry(item) ? [index] : []));

  return (
    <AdwPreferencesGroup>
      {items.map((item, index) => {
        if (!isEntry(item)) return item;
        const next = entryIndexes.find((candidate) => candidate > index);
        return cloneElement(
          item as ReactElement<DialogEntryProps & { ref: unknown }>,
          {
            ref: (node: { focus: () => void } | null) => {
              refs.current[index] = node;
            },
            onSubmitEditing: () => (next === undefined
              ? onSubmit()
              : refs.current[next]?.focus()),
          },
        );
      })}
    </AdwPreferencesGroup>
  );
}
