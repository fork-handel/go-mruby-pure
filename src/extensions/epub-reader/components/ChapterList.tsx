import AdwStatusPage from "@/components/adw/AdwStatusPage";
import { useMemo, useState } from "react";
import { FlashList } from "@shopify/flash-list";
import GtkSearchBar from "@/components/adw/GtkSearchBar";
import type { Chapter } from "@/extensions/epub-reader/components/types";
import GtkBox from "@/components/adw/GtkBox";
import GtkLabel from "@/components/adw/GtkLabel";
import GtkButton from "@/components/adw/GtkButton";
import { cn } from "@/lib/cn";

/**
 * ChapterList.vue, as the window's start pane rather than a column inside the
 * content (see ViewerSidePane). So it is built like the places sidebar it
 * stands in for: Adwaita's `.navigation-sidebar` -- rounded rows with 6px of
 * gutter either side, the current one filled with the accent.
 *
 * Drops scroll-into-view-on-select: FlashList's imperative scroll would need
 * a ref wired the way Filmstrip does, and the list is short.
 */
export default function ChapterList({
  chapters,
  currentChapter,
  onChapterSelected,
}: {
  chapters: Chapter[];
  currentChapter?: Chapter;
  onChapterSelected: (chapter: Chapter) => void;
}) {
  const [filterTerm, setFilterTerm] = useState("");

  const filteredChapters = useMemo(() => {
    const term = filterTerm.trim().toLowerCase();
    if (!term) return chapters;
    return chapters.filter((chapter) => chapter.label.toLowerCase().includes(term));
  }, [chapters, filterTerm]);

  return (
    // A utility pane shares the content's header bar, so it owns the gutter
    // above its first row and the seam against the page beside it.
    <GtkBox className="min-h-0 flex-1 border-r pt-3">
      <GtkSearchBar
        value={filterTerm}
        onChangeText={setFilterTerm}
        placeholder="Search chapters"
        icon="filter"
        accessibilityLabel="Search chapters"
        className="px-3 pb-2"
      />
      <FlashList
        // So an empty list still gives AdwStatusPage a box to centre in.
        contentContainerStyle={{ paddingHorizontal: 6, flexGrow: 1 }}
        data={filteredChapters}
        extraData={currentChapter?.id}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          <AdwStatusPage compact icon="list" title="No chapters found" />
        }
        renderItem={({ item }) => {
          const selected = currentChapter?.id === item.id;
          return (
            <GtkButton
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onChapterSelected(item)}
              data-selected={selected}
              className={cn(
                "min-h-[34px] justify-center px-3 py-1.5",
                "",
                "",
              )}
            >
              <GtkLabel
                numberOfLines={2}
                data-selected={selected}
                className={cn(
                  "",
                  "",
                )}
              >
                {item.label}
              </GtkLabel>
            </GtkButton>
          );
        }}
      />
    </GtkBox>
  );
}
