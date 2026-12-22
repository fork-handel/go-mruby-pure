"use dom";

import { useEffect, useMemo, useRef, useState } from "react";
import { Excalidraw } from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";
import * as Y from "yjs";
import { HocuspocusProvider } from "@hocuspocus/provider";
import { ExcalidrawBinding, yjsToExcalidraw } from "y-excalidraw";
import excalidrawAdapter, {
  observeAppState,
  readAppState,
  writeAppState,
} from "@plaatfm/preview-extension-excalidraw/excalidrawAdapter";
import { useDomRootHeight } from "@plaatfm/ui/rootHeight";
import { debug } from "@plaatfm/ui/debug";

const log = debug("plaat:excalidraw");

/** The one member of Excalidraw's imperative API this file calls. */
type ExcalidrawApi = { updateScene: (scene: never) => void };

/**
 * Where Excalidraw fetches its fonts, locales and lib data from.
 *
 * With this unset it builds `https://esm.sh/@excalidraw/excalidraw@<version>/
 * dist/prod/` and goes to the network the first time a text element is drawn
 * -- which the deployment's CSP (`font-src 'self'`) refuses. The assets are
 * mirrored into `public/` by `hack/excalidraw-assets.mjs`, which is what
 * upstream's web-app-excalidraw does with viteStaticCopy.
 *
 * Relative to this module rather than to `window.location.origin`, as
 * upstream resolves it: the origin is the app's, and a DOM component on
 * native is served from somewhere else entirely, so an absolute path off the
 * origin points at nothing there. It also survives a subpath deployment.
 *
 * Read when a font is wanted, not when Excalidraw is imported --
 * `FontFace.createUrls` reaches for the global as it builds each URL -- so
 * setting it here, after the import, is early enough.
 */
const ASSET_PATH = new URL("../excalidraw-assets/", import.meta.url).href;

if (typeof window !== "undefined") {
  const host = window as unknown as { EXCALIDRAW_ASSET_PATH?: string };
  host.EXCALIDRAW_ASSET_PATH ??= ASSET_PATH;
}

/** The weights index.css declares for Assistant, as it declares them. */
const ASSISTANT_WEIGHTS = [
  ["Assistant-Regular.woff2", 400],
  ["Assistant-Medium.woff2", 500],
  ["Assistant-SemiBold.woff2", 600],
  ["Assistant-Bold.woff2", 700],
] as const;

const UI_OPTIONS = Object.freeze({
  canvasActions: {
    loadScene: false,
    export: false as const,
    saveToActiveFile: false,
    toggleTheme: false,
    changeViewBackgroundColor: false,
  },
});

/**
 * The drawing, as a DOM component.
 *
 * The Y.Doc is the scene, collaborative or not: `y-excalidraw`'s binding
 * drives the canvas from a Y.Array of elements and a Y.Map of assets, and the
 * file is only what the document is hydrated from and serialised back to --
 * which is the adapter's job. That is upstream's arrangement, and it is why
 * the elements never travel through `onChange`.
 */
export default function ExcalidrawCanvas({
  content,
  isReadOnly,
  theme,
  yjsServerUrl,
  accessToken,
  documentName,
  onUpdateContent,
  onStatusChange,
}: {
  content: string;
  isReadOnly: boolean;
  theme: "light" | "dark";
  yjsServerUrl?: string;
  accessToken?: string;
  documentName?: string;
  onUpdateContent: (json: string) => Promise<void>;
  onStatusChange?: (status: string) => Promise<void>;
  // Documented as import("expo/dom").DOMProps, which resolves on native only:
  // a "use dom" component renders as an ordinary component on web and the
  // prop is ignored there, so expo's web types leave DOMProps out. This is
  // the one path that declares it for both passes.
  dom?: import("expo/build/dom/dom.types").DOMProps;
}) {
  const [mounted, setMounted] = useState(false);
  const [api, setApi] = useState<ExcalidrawApi | null>(null);
  const container = useRef<HTMLDivElement>(null);
  const collaborative = !!yjsServerUrl && !!accessToken && !!documentName;

  // The stylesheet is imported above, as upstream's web-app-excalidraw
  // imports it, minus the `@font-face` blocks metro.config.js strips from
  // it: Assistant's keep the relative `./fonts/` urls they were written
  // with, Metro does not rewrite url() inside an imported stylesheet the
  // way Vite does, and Expo's CSS transform warns per url() -- four
  // whole-sheet code frames per cold transform. So the sole declaration of
  // Assistant, the UI font, is the one injected at runtime below, against
  // the mirror. Every other font is registered at runtime by Excalidraw
  // itself through `new FontFace` and already follows EXCALIDRAW_ASSET_PATH.
  useDomRootHeight();

  // The document inside the WebView: see MarkdownEditorDom.
  useEffect(() => {
    const report = () =>
      log("page", {
        docHeight: document.documentElement.clientHeight,
        docWidth: document.documentElement.clientWidth,
        bodyRect: document.body?.getBoundingClientRect().toJSON(),
        rootRect: document.getElementById("root")?.getBoundingClientRect().toJSON(),
        rootChildren: document.getElementById("root")?.childElementCount,
        host: document.querySelector(".excalidraw-host")?.getBoundingClientRect().toJSON(),
      });
    report();
    const timer = setTimeout(report, 1500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const style = document.createElement("style");
    style.dataset.excalidrawFonts = "";
    style.textContent = ASSISTANT_WEIGHTS.map(
      ([file, weight]) => `@font-face{font-family:Assistant;src:url("${ASSET_PATH}fonts/Assistant/${file}")format("woff2");font-weight:${weight};font-style:normal;font-display:swap}`,
    ).join("");
    document.head.appendChild(style);
    setMounted(true);
    return () => style.remove();
  }, []);

  // Built once: rebuilding it would throw away whatever is on the canvas. It
  // starts empty -- seeding it is an election, below.
  const ydoc = useMemo(() => new Y.Doc(), []);

  // The file's bytes, read when seeding rather than depended on. The canvas
  // writes back through `onUpdateContent`, which the route stores and hands
  // straight back down as `content` -- so a dep on it tore the room down and
  // rebuilt it on every edit, and each rebuild synced and hydrated the file
  // in again on top of what was already there.
  const latestContent = useRef(content);
  latestContent.current = content;

  /**
   * Who seeds the document from the file.
   *
   * Alone, this client does. In a room it is whoever finds the document still
   * uninitialised once the server has sent what it has, which is the election
   * excalidrawAdapter's `initialized` flag exists for.
   *
   * Seeding before that sync is what broke: the second client filled its own
   * empty document from the same file, then the server's copy of those very
   * elements merged in beside them. Two elements then held one fractional
   * index, and Excalidraw threw `Zz >= Zz` asking for a key between them --
   * on load, before anybody had drawn a thing.
   */
  const [seeded, setSeeded] = useState(false);
  useEffect(() => {
    if (collaborative) return;
    excalidrawAdapter.hydrate(ydoc, latestContent.current);
    setSeeded(true);
  }, [collaborative, ydoc]);

  const [provider, setProvider] = useState<HocuspocusProvider | null>(null);
  useEffect(() => {
    // The canvas renders null until `seeded`, which only `onSynced` sets --
    // so a room that never syncs is a blank screen with no error.
    log("effect", {
      collaborative,
      url: yjsServerUrl,
      documentName,
      hasToken: !!accessToken,
      contentLength: content?.length ?? 0,
    });
    if (!collaborative) return;
    const next = new HocuspocusProvider({
      url: yjsServerUrl!,
      name: documentName!,
      document: ydoc,
      token: accessToken,
      onStatus: ({ status }) => {
        log("status", status);
        void onStatusChange?.(status);
      },
      onAuthenticationFailed: ({ reason }) => log("auth failed", reason),
      onAuthenticated: () => log("authenticated"),
      onConnect: () => log("connect"),
      onDisconnect: ({ event }) => log("disconnect", String(event?.reason ?? "")),
      onClose: ({ event }) => log("close", event?.code, String(event?.reason ?? "")),
      onSynced: () => {
        log("synced; fragment empty =", !excalidrawAdapter.hasContent(ydoc));
        excalidrawAdapter.hydrate(ydoc, latestContent.current);
        setSeeded(true);
      },
    });
    setProvider(next);
    return () => {
      next.destroy();
      setProvider(null);
    };
  }, [collaborative, yjsServerUrl, documentName, accessToken, ydoc]);

  // The file is written from the document, not from the canvas, and only when
  // the document actually changed -- `onChange` fires on every pointer move.
  const lastWritten = useRef<string | null>(null);
  // The route passes a new arrow every render, so the effect holds the latest
  // through a ref instead of depending on its identity -- otherwise it tears
  // down and re-runs on each render, writing every time.
  const notify = useRef(onUpdateContent);
  notify.current = onUpdateContent;

  useEffect(() => {
    // Only once the document is settled. Before the election it is empty, and
    // serializing that over the file -- which the unmount below does
    // unconditionally -- would empty the drawing.
    if (!seeded) return;
    const write = () => {
      const next = excalidrawAdapter.serialize(ydoc) as string;
      if (next === lastWritten.current) return;
      lastWritten.current = next;
      void notify.current(next);
    };
    let timer: ReturnType<typeof setTimeout> | null = null;
    const schedule = () => {
      if (timer === null)
        timer = setTimeout(() => ((timer = null), write()), WRITE_INTERVAL_MS);
    };
    ydoc.on("update", schedule);
    return () => {
      ydoc.off("update", schedule);
      if (timer !== null) clearTimeout(timer);
      write();
    };
  }, [ydoc, seeded]);

  // y-excalidraw syncs elements and assets; the scene settings are ours to
  // carry, in from remote peers here and out through `onChange` below.
  useEffect(() => {
    if (!api) return;

    const yElements = ydoc.getArray<Y.Map<unknown>>("elements");
    const yAssets = ydoc.getMap("assets");

    const binding = new ExcalidrawBinding(
      yElements,
      yAssets,
      api as never,
      provider?.awareness ?? undefined,
    );

    // Undo is wired up after the binding is built, not through its
    // `undoConfig`: that path does
    // `excalidrawDom.querySelector('[aria-label="Undo"]').addEventListener(…)`
    // with no null check, and Excalidraw renders those buttons a frame or two
    // after the API arrives -- so constructing with it throws. Waiting for the
    // buttons and then calling the same setup keeps undo on the Y.Doc, which
    // is what makes it aware of a peer's edits.
    let undoManager: Y.UndoManager | null = null;
    let stopWaiting = () => {};
    if (!isReadOnly) {
      const dom = container.current;
      const attach = () => {
        if (!dom?.querySelector('[aria-label="Undo"]')) return false;
        undoManager = new Y.UndoManager([yElements, yAssets]);
        (binding as unknown as { undoManager: Y.UndoManager }).undoManager =
          undoManager;
        (
          binding as unknown as { setupUndoRedo: (el: Element) => void }
        ).setupUndoRedo(dom);
        return true;
      };
      if (dom && !attach()) {
        const observer = new MutationObserver(() => {
          if (attach()) observer.disconnect();
        });
        observer.observe(dom, { childList: true, subtree: true });
        stopWaiting = () => observer.disconnect();
      }
    }

    const unobserve = observeAppState(ydoc, (appState) => {
      api.updateScene({ appState } as never);
    });

    return () => {
      stopWaiting();
      unobserve();
      binding.destroy();
      undoManager?.destroy();
    };
  }, [api, ydoc, provider, isReadOnly]);

  // Keyed on `seeded` too: this is evaluated on the renders before the
  // election has run, when the document is still empty, and the canvas would
  // then mount on that cached blank snapshot.
  const initialData = useMemo(
    () => ({
      elements: yjsToExcalidraw(ydoc.getArray<Y.Map<unknown>>("elements")),
      appState: readAppState(ydoc),
    }),
    [ydoc, seeded],
  );

  // Nothing is drawn until the document is settled: `initialData` is read
  // once, and mounting on an empty document would start everyone on a blank
  // canvas that the binding then has to repopulate.
  log("render", { mounted, seeded });
  if (!mounted || !seeded) return null;

  return (
    <div
      ref={container}
      className="excalidraw-host"
      style={{ width: "100%", height: "100%" }}
    >
      <Excalidraw
        initialData={initialData as never}
        excalidrawAPI={((instance: ExcalidrawApi) => setApi(instance)) as never}
        viewModeEnabled={isReadOnly}
        theme={theme}
        UIOptions={UI_OPTIONS}
        onChange={
          ((_elements: unknown, appState: Record<string, unknown>) => {
            if (isReadOnly) return;
            writeAppState(ydoc, appState);
          }) as never
        }
        onPointerUpdate={
          ((payload: {
            pointer: { x: number; y: number; tool: "pointer" | "laser" };
            button: "down" | "up";
          }) => {
            const awareness = provider?.awareness;
            if (!awareness) return;
            awareness.setLocalStateField("pointer", payload.pointer);
            awareness.setLocalStateField("button", payload.button);
          }) as never
        }
      />
    </div>
  );
}

/** How often a document change may be written back to the file. */
const WRITE_INTERVAL_MS = 500;
