import type { Chapter } from "@plaatfm/preview-extension-epub-reader/components/types";

/** What a reader exposes to the screen, whichever half of the split answers. */
export type EpubBook = {
  ref: (node: unknown) => void;
  chapters: Chapter[];
  currentChapterHref: string | null;
  loading: boolean;
  atStart: boolean;
  atEnd: boolean;
  /** 0-100 across the whole book, or null until the locations are generated. */
  progress: number | null;
  searchResultCount: number;
  hasMoreSearchResults: boolean;
  currentSearchResultIndex: number;
  searching: boolean;
  next: () => void;
  prev: () => void;
  goToChapter: (href: string) => void;
  seek: (percent: number) => void;
  search: (term: string) => void;
  nextSearchResult: () => void;
  previousSearchResult: () => void;
  closeSearch: () => void;
};
