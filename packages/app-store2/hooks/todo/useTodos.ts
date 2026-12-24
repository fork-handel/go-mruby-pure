import { useEffect, useState } from "react";

import { type Item, loadItems, saveItems } from "@/lib/todo/storage";

/** The list, kept in the browser: every change is written as it is made. */
export function useTodos() {
  const [items, setItems] = useState<Item[]>([]);
  const [draft, setDraft] = useState("");

  useEffect(() => setItems(loadItems()), []);

  const update = (next: Item[]) => {
    setItems(next);
    saveItems(next);
  };

  const add = () => {
    const text = draft.trim();
    if (!text) return;
    update([...items, { text, done: false }]);
    setDraft("");
  };

  const toggle = (index: number) =>
    update(
      items.map((
        item,
        i,
      ) => (i === index ? { ...item, done: !item.done } : item)),
    );

  const remove = (index: number) => update(items.filter((_, i) => i !== index));

  return { items, draft, setDraft, add, toggle, remove };
}
