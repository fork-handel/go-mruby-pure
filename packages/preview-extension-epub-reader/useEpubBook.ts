import type { EpubBook } from "@plaatfm/preview-extension-epub-reader/types";

const IDLE: EpubBook = {
  ref: () => {},
  chapters: [],
  currentChapterHref: null,
  loading: false,
  atStart: true,
  atEnd: true,
  progress: null,
  searchResultCount: 0,
  hasMoreSearchResults: false,
  currentSearchResultIndex: -1,
  searching: false,
  next: () => {},
  prev: () => {},
  goToChapter: () => {},
  seek: () => {},
  search: () => {},
  nextSearchResult: () => {},
  previousSearchResult: () => {},
  closeSearch: () => {},
};

/**
 * epubjs renders into a DOM iframe, so there is no native reader (and no
 * react-native epub primitive to put behind this). The native half reports an
 * idle book, which the screen shows as an empty reader.
 */
export function useEpubBook(_args: {
  data: ArrayBuffer | undefined;
  fontSizePercentage: number;
  dark: boolean;
  storageKey: string;
}): EpubBook {
  return IDLE;
}
