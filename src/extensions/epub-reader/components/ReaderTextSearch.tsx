import { useState } from "react";
import GtkSearchBar from "@/components/adw/GtkSearchBar";
import GtkBox from "@/components/adw/GtkBox";
import GtkImage from "@/components/adw/GtkImage";
import GtkLabel from "@/components/adw/GtkLabel";
import GtkButton from "@/components/adw/GtkButton";
import { cn } from "@/lib/cn";

/**
 * Find-in-book, as Adwaita does it: a search bar that appears between the
 * header bar and the content, holding one entry, the match counter and the
 * step/close buttons. Papers' find bar is the same shape.
 *
 * ReaderTextSearch.vue is an `oc-drop` panel, and this was ported as a modal
 * over a scrim with a full-width slab hanging from the top -- which dims the
 * page you are searching and covers the text you are looking for. A find bar
 * takes a strip of the window and leaves the rest readable.
 */
export default function ReaderTextSearch({
  visible,
  onRequestClose,
  searching,
  resultCount,
  hasMoreResults,
  currentResultIndex,
  canNavigateThroughResults,
  onSearchTermChanged,
  onGoToPreviousResult,
  onGoToNextResult,
  onCloseSearch,
}: {
  visible: boolean;
  onRequestClose: () => void;
  searching: boolean;
  resultCount: number;
  hasMoreResults: boolean;
  currentResultIndex: number;
  canNavigateThroughResults: boolean;
  onSearchTermChanged: (value: string) => void;
  onGoToPreviousResult: () => void;
  onGoToNextResult: () => void;
  onCloseSearch: () => void;
}) {
  const [searchTerm, setSearchTerm] = useState("");

  const statusLabel = searching
    ? "Searching…"
    : searchTerm.trim() === ""
      ? ""
      : resultCount <= 0 || currentResultIndex < 0
        ? "0/0"
        : `${currentResultIndex + 1}/${hasMoreResults ?`${resultCount}+`: resultCount}`;

  function close() {
    setSearchTerm("");
    onSearchTermChanged("");
    onCloseSearch();
    onRequestClose();
  }

  if (!visible) return null;

  return (
    <GtkBox className="shrink-0 flex-row items-center gap-2 border-b px-3 py-2">
      {/* The entry is sized, not stretched: a find bar is one field, and a
          field that spans the window reads as a form. */}
      <GtkSearchBar
        value={searchTerm}
        onChangeText={(value) => {
          setSearchTerm(value);
          onSearchTermChanged(value.trim());
        }}
        placeholder="Search in book"
        accessibilityLabel="Search in book"
        autoFocus
        onSubmitEditing={onGoToNextResult}
        onKeyPress={({ nativeEvent }) => {
          if (nativeEvent.key === "Escape") close();
        }}
        className="w-[320px] max-w-full"
      />

      <GtkLabel className="min-w-[52px] tabular-nums">
        {statusLabel}
      </GtkLabel>

      <GtkBox className="flex-row items-center gap-0.5">
        <Step
          label="Previous match"
          icon="chevron-up"
          disabled={!canNavigateThroughResults}
          onPress={onGoToPreviousResult}
        />
        <Step
          label="Next match"
          icon="chevron-down"
          disabled={!canNavigateThroughResults}
          onPress={onGoToNextResult}
        />
        <Step label="Close search" icon="x" onPress={close} />
      </GtkBox>
    </GtkBox>
  );
}

function Step({
  label,
  icon,
  disabled,
  onPress,
}: {
  label: string;
  icon: "chevron-up" | "chevron-down" | "x";
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <GtkButton
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      className={cn(
        "size-[34px] items-center justify-center",
        "",
      )}
    >
      <GtkImage name={icon} size={16} className="" />
    </GtkButton>
  );
}
