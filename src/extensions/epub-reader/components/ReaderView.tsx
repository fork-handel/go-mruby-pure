import type { ReactNode } from "react";
import GtkBox from "@/components/adw/GtkBox";
import GtkImage from "@/components/adw/GtkImage";
import GtkButton from "@/components/adw/GtkButton";

/**
 * Ported from web-app-epub-reader/src/components/ReaderView.vue: the book's
 * box plus the prev/next overlay buttons. `bookContainerRef` is the Vue
 * version's `getBookContainer()` -- on web an RN view is a DOM node, which is
 * what epubjs paints its rendition into.
 */
export default function ReaderView({
  navigateLeftDisabled,
  navigateRightDisabled,
  onNavigateLeft,
  onNavigateRight,
  bookContainerRef,
  children,
}: {
  navigateLeftDisabled: boolean;
  navigateRightDisabled: boolean;
  onNavigateLeft: () => void;
  onNavigateRight: () => void;
  /** ReaderView.vue's `getBookContainer()`: what epubjs renders the book into. */
  bookContainerRef?: (node: unknown) => void;
  children?: ReactNode;
}) {
  return (
    <GtkBox className="min-h-0 flex-1 flex-row items-stretch gap-2 px-2 py-2 sm:px-4">
      <GtkBox className="flex-1 items-center justify-center overflow-hidden">
        <GtkBox className="relative h-full min-h-[420px] w-full max-w-[650px]">
          <GtkBox ref={bookContainerRef} className="size-full">
            {children}
          </GtkBox>
          <GtkButton
            accessibilityRole="button"
            accessibilityLabel="Navigate to previous page"
            disabled={navigateLeftDisabled}
            onPress={onNavigateLeft}
            className="absolute left-0 top-1/2 -ml-10 -translate-y-1/2 p-1"
          >
            <GtkImage name="chevron-left" size={30} className={navigateLeftDisabled ? "" : ""} />
          </GtkButton>
          <GtkButton
            accessibilityRole="button"
            accessibilityLabel="Navigate to next page"
            disabled={navigateRightDisabled}
            onPress={onNavigateRight}
            className="absolute right-0 top-1/2 -mr-10 -translate-y-1/2 p-1"
          >
            <GtkImage name="chevron-right" size={30} className={navigateRightDisabled ? "" : ""} />
          </GtkButton>
        </GtkBox>
      </GtkBox>
    </GtkBox>
  );
}
