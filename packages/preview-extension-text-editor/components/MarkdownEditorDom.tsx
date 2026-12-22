"use dom";

import { useEffect, useMemo, useRef, useState, type Ref } from "react";
import { useDOMImperativeHandle } from "expo/dom";
import type { DOMImperativeFactory } from "expo/build/dom/dom.types";
import type { JSONValue } from "expo/build/dom/dom.types";
import * as Y from "yjs";
import { HocuspocusProvider } from "@hocuspocus/provider";
import type { ContentType } from "@plaatfm/extension-system/types";
import { createStatePublisher } from "@plaatfm/preview-extension-text-editor/bridge/statePublisher";
import type { BridgeStateValues } from "@plaatfm/extension-system/types";
import { createActionStateBridge, createRunActionBridge, describeGroups } from "@plaatfm/preview-extension-text-editor/editor/bridges";
import type { ActionGroupDescriptor } from "@plaatfm/extension-system/types";
import { useTextEditor } from "@plaatfm/preview-extension-text-editor/editor/useTextEditor";
import { useDomRootHeight } from "@plaatfm/ui/rootHeight";
import { useExtensionBus } from "@plaatfm/extension-system/bus";
import { debug } from "@plaatfm/ui/debug";
import { resolveStrategy } from "@plaatfm/preview-extension-text-editor/editor/strategies";
import { makeTiptapYjsAdapter } from "@plaatfm/preview-extension-text-editor/editor/yjsAdapter";
import TextEditorContent from "@plaatfm/preview-extension-text-editor/editor/components/TextEditorContent";
import TextEditorLinkBubbleMenu from "@plaatfm/preview-extension-text-editor/editor/components/TextEditorLinkBubbleMenu";
import TextEditorLinkPanel from "@plaatfm/preview-extension-text-editor/editor/components/TextEditorLinkPanel";
import TextEditorTableBubbleMenu from "@plaatfm/preview-extension-text-editor/editor/components/TextEditorTableBubbleMenu";
import { EDITOR_CSS } from "@plaatfm/preview-extension-text-editor/components/editorStyles";

/**
 * The text editor, as a DOM component.
 *
 * Tiptap is ProseMirror, which is the DOM; Expo's guide says the web is the
 * right way to render rich text and names TipTap as the example. `"use dom"`
 * renders this in a WebView on native and as an ordinary component on web, so
 * there is one implementation rather than a platform split.
 *
 * The Yjs session runs in here, not in the app: on native this is a separate
 * JavaScript engine and a Y.Doc cannot cross the bridge, whose props are
 * serialisable JSON. So the editor owns the document and the connection, and
 * the app gets content back through `onUpdateContent` -- a top-level async
 * prop, because Expo requires native actions to be exactly that.
 */
/**
 * What the app can ask the editor to do. Expo types a DOM handle's members as
 * `(...args: JSONValue[]) => void`, so the members are declared that shape and
 * the app gets the narrower signatures through `EditorDomCommands`.
 */
export interface EditorDomHandle extends DOMImperativeFactory {
  runAction: (...args: JSONValue[]) => void;
  focus: (...args: JSONValue[]) => void;
}

/** The same handle, as the app calls it. */
export type EditorDomCommands = {
  runAction: (id: string) => Promise<void>;
  focus: () => Promise<void>;
};

const log = debug("plaat:editor");

export default function MarkdownEditorDom({
  content,
  contentType,
  isReadOnly,
  theme,
  driveId,
  // Collaboration is off when these are absent, which is how upstream treats
  // an unset yjsServerUrl too: the editor works, it just does not sync.
  yjsServerUrl,
  accessToken,
  documentName,
  userName,
  userColor,
  onUpdateContent,
  onStatusChange,
  onStateUpdate,
  onGroups,
  ref,
}: {
  content: string;
  contentType: ContentType;
  isReadOnly: boolean;
  theme: "light" | "dark";
  driveId?: string;
  yjsServerUrl?: string;
  accessToken?: string;
  documentName?: string;
  userName?: string;
  userColor?: string;
  onUpdateContent: (content: string) => Promise<void>;
  onStatusChange?: (status: string) => Promise<void>;
  /**
   * The merged bridge state, for a toolbar outside this component. A native
   * action, because that is the only way out of a WebView -- and on web it is
   * an ordinary callback, so one path serves both.
   */
  onStateUpdate?: (state: BridgeStateValues) => Promise<void>;
  /** The toolbar's shape. Sent once the content type has resolved. */
  onGroups?: (groups: ActionGroupDescriptor[]) => Promise<void>;
  /** How the app reaches in: the documented native-to-DOM direction. */
  ref: Ref<EditorDomHandle>;
  // Documented as import("expo/dom").DOMProps, which resolves on native only:
  // a "use dom" component renders as an ordinary component on web and the
  // prop is ignored there, so expo's web types leave DOMProps out. This is
  // the one path that declares it for both passes.
  dom?: import("expo/build/dom/dom.types").DOMProps;
}) {
  const { subscribe } = useExtensionBus();
  const [mounted, setMounted] = useState(false);
  // The link panel lives in plain (non-reactive) editor state, so closing it
  // has to ask for a render.
  const [, setLinkPanelTick] = useState(0);
  const [status, setStatus] = useState<string | null>(null);
  const [serverUrl, setServerUrl] = useState<string>("");
  useEffect(() => subscribe("server.changed", setServerUrl), []);
  const collaborative = !!yjsServerUrl && !!accessToken && !!documentName;

  useDomRootHeight();

  // Does the document inside the WebView have any size? The native side
  // reports a correctly sized WebView, so a blank screen past that point is
  // the page itself -- which is how the missing root height was found.
  useEffect(() => {
    const report = () =>
      log("page", {
        docHeight: document.documentElement.clientHeight,
        docWidth: document.documentElement.clientWidth,
        bodyRect: document.body?.getBoundingClientRect().toJSON(),
        rootRect: document.getElementById("root")?.getBoundingClientRect().toJSON(),
        rootChildren: document.getElementById("root")?.childElementCount,
        ...(() => {
          const pm = document.querySelector(".text-editor-content .ProseMirror");
          const box = document.querySelector(".text-editor-content");
          if (!pm || !box) return { prosemirror: "not mounted" };
          const style = getComputedStyle(pm);
          return {
            pmPadding: style.padding,
            pmFont: style.fontFamily,
            pmRect: pm.getBoundingClientRect().toJSON(),
            contentRect: box.getBoundingClientRect().toJSON(),
            contentScrollTop: box.scrollTop,
            // The wrapper @tiptap/react puts between them, which is where a
            // `height: 100%` on the editor actually resolves.
            wrapper: pm.parentElement?.className || "(none)",
          };
        })(),
      });
    report();
    const timer = setTimeout(report, 1500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const style = document.createElement("style");
    style.dataset.textEditor = "";
    style.textContent = EDITOR_CSS;
    document.head.appendChild(style);
    setMounted(true);
    return () => style.remove();
  }, []);

  // One doc and one connection per document, built in an effect rather than
  // while rendering: the provider reports its status synchronously, and the
  // app sets state from that -- which during render is a React error.
  const [room, setRoom] = useState<{ ydoc: Y.Doc; provider: HocuspocusProvider } | null>(null);

  // Filled in below, once the editor exists: `onSynced` fires long after this
  // effect, so the seed is read through a ref rather than closed over.
  const seed = useRef<() => void | Promise<void>>(() => {});

  useEffect(() => {
    // With collab on the doc is the only source of text, and it is seeded
    // in `onSynced` -- a room that never syncs opens blank with no error.
    log("effect", {
      collaborative,
      url: yjsServerUrl,
      documentName,
      hasToken: !!accessToken,
      contentLength: content?.length ?? 0,
    });
    if (!collaborative) return;
    const ydoc = new Y.Doc();
    const provider = new HocuspocusProvider({
      url: yjsServerUrl!,
      name: documentName!,
      document: ydoc,
      token: accessToken,
      onStatus: ({ status: next }) => {
        log("status", next);
        setStatus(next);
        void onStatusChange?.(next);
      },
      onAuthenticationFailed: ({ reason }) => log("auth failed", reason),
      onAuthenticated: () => log("authenticated"),
      onConnect: () => log("connect"),
      onDisconnect: ({ event }) => log("disconnect", String(event?.reason ?? "")),
      onClose: ({ event }) => log("close", event?.code, String(event?.reason ?? "")),
      onSynced: () => {
        log("synced");
        void seed.current();
      },
    });
    setRoom({ ydoc, provider });
    return () => {
      provider.destroy();
      ydoc.destroy();
      setRoom(null);
    };
  }, [collaborative, yjsServerUrl, documentName, accessToken]);

  useEffect(() => {
    const awareness = room?.provider.awareness;
    if (awareness && userName) {
      awareness.setLocalStateField("user", { name: userName, color: userColor });
    }
  }, [room, userName, userColor]);

  const instance = useTextEditor({
    contentType,
    modelValue: content,
    readonly: isReadOnly,
    driveId,
    ydoc: room?.ydoc,
    awareness: room?.provider.awareness ?? undefined,
    onUpdate: (value) => void onUpdateContent(value),
    ariaLabel: "Document",
  });

  /**
   * The room starts empty, and a Y.Doc is what the editor reads -- so with no
   * seeding the file opened blank. ExcalidrawCanvas does the same thing for
   * the same reason, and for the same reason waits for `onSynced`: seeding
   * before the server has sent what it has means a second client fills its
   * own empty document from the file and both copies then merge.
   */
  seed.current = async () => {
    const ydoc = room?.ydoc;
    if (!ydoc || !content) return;

    const adapter = makeTiptapYjsAdapter(() => resolveStrategy(contentType, instance.state, serverUrl));

    // Not `hasContent`: that is only "the fragment has nodes", and an empty
    // paragraph counts -- which is exactly what every open before this seeded
    // left in the room, so the file would never load into it again. What
    // decides is whether the room holds any text.
    // `serialize` is declared string | Promise<string>; the tiptap adapter is
    // synchronous, but the contract allows either.
    const existing = adapter.hasContent(ydoc) ? await adapter.serialize(ydoc) : "";
    log("seed; room text length =", existing.trim().length);
    if (existing.trim()) return;

    // The blank paragraph still has to go, or the file lands underneath it.
    adapter.reset?.(ydoc);
    adapter.hydrate(ydoc, content);
    log("hydrated; room text length now =", String(await adapter.serialize(ydoc)).trim().length);
  };

  // Publishing is debounced in tentap; here the editor already re-renders per
  // transaction, so the state goes out with it.
  const bridges = useMemo(
    () => [createActionStateBridge(instance.actionGroups), createRunActionBridge(instance.actionGroups)],
    [instance.actionGroups],
  );
  // Published off the editor's own transactions, not off rendering: the app
  // re-renders when this lands, which would otherwise publish again.
  //
  // Debounced, which is not a nicety: every action's `isEnabled` runs
  // `editor.can()`, and that clones the state. Doing seventy of those on each
  // keystroke is what hangs the page -- the same reason tentap's publisher
  // debounces, which is this one.
  const lastPublished = useRef("");
  useEffect(() => {
    const editor = instance.editor;
    if (!editor || !onStateUpdate) return;

    const publisher = createStatePublisher(
      (state) => {
        const encoded = JSON.stringify(state);
        if (encoded === lastPublished.current) return;
        lastPublished.current = encoded;
        void onStateUpdate(state);
      },
      () => bridges,
      // tentap's default is 10ms for a dozen toggles. This set is seventy
      // actions, each cloning the state through `can()`, so it is slower.
      120,
    );

    const schedule = () => publisher.schedule(editor);
    publisher.publishNow(editor);
    editor.on("transaction", schedule);
    editor.on("selectionUpdate", schedule);
    return () => {
      publisher.cancel();
      editor.off("transaction", schedule);
      editor.off("selectionUpdate", schedule);
    };
  }, [instance.editor, bridges, onStateUpdate]);

  const sentGroups = useRef(false);
  useEffect(() => {
    if (!instance.editor || !onGroups || sentGroups.current) return;
    sentGroups.current = true;
    void onGroups(describeGroups(instance.actionGroups()));
  }, [instance.editor, contentType, onGroups]);

  useDOMImperativeHandle(
    ref,
    () => ({
      // An id, not a closure: a native action takes serialisable arguments
      // only, so the action itself stays here and the app names it.
      runAction: (id) => {
        const editor = instance.editor;
        if (!editor) return;
        bridges[1].onBridgeMessage?.(
          editor,
          { type: "run-action", payload: { id: String(id) } },
          () => {},
        );
      },
      focus: () => instance.focus(),
    }),
    [instance.editor, bridges],
  );

  // The first peer in an empty room seeds it from the file it opened.
  useEffect(() => {
    if (!instance.editor || !room || !content) return;
    const seed = () => {
      if (room.ydoc.getXmlFragment("default").length === 0) instance.setContent(content);
    };
    if (room.provider.isSynced) seed();
    else room.provider.on("synced", seed);
  }, [instance.editor, room, content]);

  if (!mounted) return null;

  return (
    <div className="" data-theme={theme}>
      {instance.editor ? (
        <TextEditorContent
          editor={instance.editor}
          state={instance.state}
          getContent={instance.getContent}
          setContent={instance.setContent}
        />
      ) : null}
      {instance.editor && !isReadOnly ? (
        <>
          <TextEditorLinkBubbleMenu editor={instance.editor} state={instance.state} />
          <TextEditorTableBubbleMenu editor={instance.editor} />
          <TextEditorLinkPanel
            editor={instance.editor}
            state={instance.state}
            onClose={() => setLinkPanelTick((value) => value + 1)}
          />
        </>
      ) : null}
    </div>
  );
}
