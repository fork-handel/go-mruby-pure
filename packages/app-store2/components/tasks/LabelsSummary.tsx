import GtkLabel from "@plaatfm/ui/GtkLabel";

import type { Label } from "@/client/tasks/types";

/** One-line summary of a task's labels (Planify Widgets/LabelsSummary), as used in row subtitles. */
export function LabelsSummary({ labels }: { labels: Label[] }) {
  if (!labels.length) return null;
  return (
    <GtkLabel dimmed>{labels.map((l) => l.title ?? "").join(", ")}</GtkLabel>
  );
}
