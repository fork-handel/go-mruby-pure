import ePub, { type Book, type Rendition, type Location } from "epubjs";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { Chapter } from "@plaatfm/preview-extension-epub-reader/components/types";
import type { EpubBook } from "@plaatfm/preview-extension-epub-reader/types";
import { debug } from "@plaatfm/ui/debug";

/**
 * App.vue's `getSearchableSpineItems`. `Book.spine` is a Spine object, not an
 * array -- iterating it threw "instance.spine is not iterable" and took the
 * whole reader down the moment anything was typed into the find bar. The
 * items live on `spineItems`, with `items` as the older name.
 */
type SpineItem = {
  load: (request: unknown) => Promise<unknown>;
  find: (term: string) => Promise<{ cfi?: string }[]>;
  unload: () => void;
};

function searchableSpineItems(instance: Book): SpineItem[] {
  const spine = instance.spine as unknown as {
    spineItems?: unknown;
    items?: unknown;
  };
  const candidates = spine.spineItems ?? spine.items;
  return Array.isArray(candidates) ? (candidates as SpineItem[]) : [];
}

/** The one place the page's look is spelled, for both paths that apply it. */
function applyTheme(
  view: Rendition,
  { fontSizePercentage, dark }: { fontSizePercentage: number; dark: boolean },
) {
  const color = dark ? "#ffffff" : "#000000";
  const background = dark ? "#1e1e20" : "#ffffff";

  // `override` only reaches `body`, which left the content document's `html`
  // at the browser default -- a white sheet around a dark page.
  view.themes.default({ "html, body": { color, background } });
  view.themes.fontSize(`${fontSizePercentage}%`);
  view.themes.override("color", color);
  view.themes.override("background", background);
}

/** App.vue's GLOBAL_LOCATION_CHARS: how finely the progress bar can seek. */
const LOCATION_CHARS = 1000;
const MAX_SEARCH_RESULTS = 200;

const log = debug("plaat:epub");

/** Where the last read position is kept, per file, as App.vue's useLocalStorage does. */
function readStoredCfi(key: string) {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? "{}") as { cfi?: string }).cfi;
  } catch {
    return undefined;
  }
}

function storeCfi(key: string, cfi: string) {
  try {
    localStorage.setItem(key, JSON.stringify({ cfi }));
  } catch {
    /* private window, blocked storage: the position is a convenience. */
  }
}

/**
 * The reader itself: epubjs parses the bytes and paints paginated HTML into a
 * container it owns, so this hook is the whole of the book's behaviour and
 * the components around it stay presentational.
 *
 * Ported from web-app-epub-reader/src/App.vue.
 */
export function useEpubBook({
  data,
  fontSizePercentage,
  dark,
  storageKey,
}: {
  data: ArrayBuffer | undefined;
  fontSizePercentage: number;
  dark: boolean;
  storageKey: string;
}): EpubBook {
  const container = useRef<HTMLElement | null>(null);
  const book = useRef<Book | null>(null);
  const rendition = useRef<Rendition | null>(null);
  const searchId = useRef(0);

  const [chapters, setChapters] = useState<Chapter[]>([]);
  // What the rendition should look like, readable from the async path that
  // creates it as well as from the effect that tracks later changes.
  const settings = useRef({ fontSizePercentage, dark });
  const [currentChapterHref, setCurrentChapterHref] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(true);
  const [progress, setProgress] = useState<number | null>(null);
  const [results, setResults] = useState<string[]>([]);
  const [hasMoreSearchResults, setHasMore] = useState(false);
  const [currentSearchResultIndex, setIndex] = useState(-1);
  const [searching, setSearching] = useState(false);

  // A callback ref, because the container only exists once the reader view has
  // laid out -- and on web an RN view *is* the DOM node epubjs renders into.
  const [node, setNode] = useState<HTMLElement | null>(null);
  const ref = useCallback((value: unknown) => {
    container.current = (value as HTMLElement | null) ?? null;
    setNode(container.current);
  }, []);

  useEffect(() => {
    if (!data || !node) return;

    let live = true;
    const instance = ePub(data);
    book.current = instance;
    setLoading(true);
    setProgress(null);

    void instance.loaded.navigation.then(({ toc }) => {
      // A nav document is pretty-printed XML, so epubjs hands back the text
      // node as it stands -- "\n        Alice's Adventures\n      ". RN's
      // Text renders `pre-wrap`, so untrimmed that indents the row and spends
      // the first line on whitespace, truncating the title that follows.
      if (live) {
        setChapters(
          (toc as unknown as Chapter[]).map((chapter) => ({
            ...chapter,
            label: chapter.label.replace(/\s+/g, " ").trim(),
          })),
        );
      }
    });

    void (async () => {
      await instance.ready;
      if (!live) return;

      const view = instance.renderTo(node, {
        flow: "paginated",
        spread: "none",
        width: "100%",
        height: "100%",
      });
      rendition.current = view;
      // The effects below fire once before this exists and never again --
      // their deps do not change while a book is open -- so a freshly opened
      // book never got its theme at all. Font size happened to match the
      // default; the colours did not, which is why a dark app rendered a
      // white page.
      applyTheme(view, settings.current);

      await view.display(readStoredCfi(storageKey));

      view.on("relocated", (location: Location) => {
        setLoading(false);
        if (!location) return;
        if (location.start?.cfi) storeCfi(storageKey, location.start.cfi);
        setAtStart(location.atStart === true);
        setAtEnd(location.atEnd === true);
        setCurrentChapterHref(location.start?.href ?? null);
        const percentage = instance.locations?.percentageFromCfi?.(location.start?.cfi);
        if (typeof percentage === "number") setProgress(percentage * 100);
      });

      // Generating locations walks the whole book, so it runs after the first
      // page is already on screen; until it finishes there is no percentage.
      void instance.locations.generate(LOCATION_CHARS).then(() => log("locations ready"));
    })();

    return () => {
      live = false;
      rendition.current?.destroy();
      rendition.current = null;
      instance.destroy();
      book.current = null;
      setChapters([]);
      setCurrentChapterHref(null);
      setProgress(null);
    };
  }, [data, node, storageKey]);

  // Theme and size are applied to the live rendition rather than re-rendering.
  useEffect(() => {
    settings.current = { fontSizePercentage, dark };
    if (rendition.current) applyTheme(rendition.current, settings.current);
  }, [fontSizePercentage, dark]);

  const display = useCallback(async (target: string) => {
    await rendition.current?.display(target);
  }, []);

  const closeSearch = useCallback(() => {
    searchId.current += 1;
    setResults([]);
    setHasMore(false);
    setIndex(-1);
    setSearching(false);
  }, []);

  const search = useCallback(
    (term: string) => {
      const id = (searchId.current += 1);
      const instance = book.current;
      if (!term || !instance) return closeSearch();

      setSearching(true);
      void (async () => {
        const found: string[] = [];
        let capped = false;
        const load = instance.load.bind(instance);

        for (const item of searchableSpineItems(instance)) {
          if (id !== searchId.current || capped) break;
          try {
            await item.load(load);
            for (const match of (await item.find(term)) as { cfi?: string }[]) {
              if (!match.cfi) break;
              found.push(match.cfi);
              if (found.length > MAX_SEARCH_RESULTS) {
                found.length = MAX_SEARCH_RESULTS;
                capped = true;
                break;
              }
            }
          } finally {
            item.unload();
          }
        }

        if (id !== searchId.current) return;
        setResults(found);
        setHasMore(capped);
        setIndex(found.length ? 0 : -1);
        setSearching(false);
        if (found.length) await display(found[0]);
      })();
    },
    [closeSearch, display],
  );

  const goToResult = useCallback(
    (index: number) => {
      if (!results.length) return;
      setIndex(index);
      void display(results[index]);
    },
    [results, display],
  );

  return {
    ref,
    chapters,
    currentChapterHref,
    loading,
    atStart,
    atEnd,
    progress,
    searchResultCount: results.length,
    hasMoreSearchResults,
    currentSearchResultIndex,
    searching,
    next: () => void rendition.current?.next(),
    prev: () => void rendition.current?.prev(),
    goToChapter: (href: string) => void display(href),
    seek: (percent: number) => {
      const cfi = book.current?.locations?.cfiFromPercentage?.(
        Math.min(100, Math.max(0, percent)) / 100,
      );
      if (cfi) void display(cfi);
    },
    search,
    nextSearchResult: () =>
      goToResult(
        currentSearchResultIndex < 0 || currentSearchResultIndex >= results.length - 1
          ? 0
          : currentSearchResultIndex + 1,
      ),
    previousSearchResult: () =>
      goToResult(currentSearchResultIndex <= 0 ? results.length - 1 : currentSearchResultIndex - 1),
    closeSearch,
  };
}
