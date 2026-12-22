import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import type {Ref} from 'react';
import { Dimensions, useColorScheme, View } from "react-native";
import AdwToolbarView from "@plaatfm/ui/AdwToolbarView";
import GtkActionBar from "@plaatfm/ui/GtkActionBar";
import GtkBox from "@plaatfm/ui/GtkBox";
import GtkLabel from "@plaatfm/ui/GtkLabel";
import { cn } from "@plaatfm/ui/cn";
import EditorToolbar from "@plaatfm/preview-extension-text-editor/components/EditorToolbar";
import MarkdownEditorDom from "@plaatfm/preview-extension-text-editor/components/MarkdownEditorDom";
import { debug } from "@plaatfm/ui/debug";
import type { EditorDomHandle } from "@plaatfm/preview-extension-text-editor/components/MarkdownEditorDom";
import type { ActionGroupDescriptor } from "@plaatfm/extension-system/types";
import { useBridgeState, useBridgeStateStore } from "@plaatfm/preview-extension-text-editor/bridge/useBridgeState";
import {extensionOf} from '@plaatfm/core/utils/file_extension';
import type { ContentType } from "@plaatfm/extension-system/types";
import { useServerUrl } from "@plaatfm/core/context/server";
import { useWebConfig } from "@plaatfm/core/utils/web_config";
import { getServerCredentials } from "@plaatfm/core/utils/credentials";
import type {Resource} from '@plaatfm/extension-system/types';


export type TextEditorHandle = { save: () => Promise<void>; getContent: () => string };

type Props = {
    initialContent: string;
    resource?: Resource | null;
    driveId?: string;
    isReadOnly?: boolean;
    onSave: (content: string) => Promise<void>;
    onDirtyChange?: (dirty: boolean) => void;
    me?: { displayName?: string };
    innerRef?: Ref<TextEditorHandle>;
};

export type {Props as TextEditorProps};

/**
 * Ported from web-app-text-editor/src/App.vue: a Tiptap editor on a shared
 * Y.Doc, collaborative when the server configured a Yjs URL.
 *
 * The editor itself is a DOM component (MarkdownEditorDom), so everything
 * below the bridge is markdown strings and the document never leaves that
 * engine. `ref` keeps exposing `save`/`getContent` so the route can still
 * drive its leave-guard from outside.
 */
const log = debug("plaat:editor");


/**
 * Which editor the file gets, as App.vue decides it: markdown for the
 * markdown-ish extensions, HTML for html, tiptap's own JSON for .ocnote, and
 * plain text for everything else the editor claims.
 */
const MARKDOWN = new Set(["md", "markdown", "mdx"]);
const HTML = new Set(["html", "htm"]);

function contentTypeFor(name: string | undefined): ContentType {
  const extension = name ? extensionOf(name) : "";
  if (extension === "ocnote") return "tiptap-json";
  if (MARKDOWN.has(extension)) return "markdown";
  if (HTML.has(extension)) return "html";
  return "plain-text";
}

/** The caret colour a peer is drawn with; stable per user, as upstream's is. */
function colorFor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) % 360;
  return `hsl(${hash}, 68%, 52%)`;
}

export default function TextEditor(
  { initialContent, resource, driveId, isReadOnly = false, onSave, onDirtyChange, me, innerRef }: Props,
) {
  const serverUrl = useServerUrl();
  const { yjsServerUrl } = useWebConfig(serverUrl);
  // Read the fresh token from keychain (not a React session snapshot) so a
  // rotated 5-minute token is picked up on mount/reconnect. See specs/02 R1.
  const [accessToken, setAccessToken] = useState<string | undefined>();
  useEffect(() => {
    if (!serverUrl) {
      return;
    }
    void (async () => {
      const credential = await getServerCredentials(serverUrl);
      if (credential?.token) {
        setAccessToken(credential.token);
      }
    })().catch(() => undefined);
  }, [serverUrl]);
  const dark = useColorScheme() === "dark";

  const content = useRef(initialContent);
  const [dirty, setDirty] = useState(false);

  // The editor publishes its state out; the toolbar reads it here and sends
  // ids back through the handle. Nothing else crosses the boundary.
  const { store, publish } = useBridgeStateStore();
  const published = useBridgeState(store);
  const [groups, setGroups] = useState<ActionGroupDescriptor[]>([]);
  const editorRef = useRef<EditorDomHandle>(null);
  /** The box the WebView fills, for measureInWindow. */
  const domViewRef = useRef<React.ComponentRef<typeof View>>(null);
  const onGroups = useCallback(async (next: ActionGroupDescriptor[]) => setGroups(next), []);
  const [status, setStatus] = useState<string | null>(null);
  const onStatusChange = useCallback(async (next: string) => setStatus(next), []);

  useEffect(() => onDirtyChange?.(dirty), [dirty, onDirtyChange]);

  // A native action: Expo requires these to be top-level async props, and
  // they are the only way out of the DOM component.
  const onUpdateContent = useCallback(async (markdown: string) => {
    content.current = markdown;
    setDirty(markdown !== initialContent);
  }, [initialContent]);

  const save = useCallback(async () => {
    await onSave(content.current);
    setDirty(false);
  }, [onSave]);

    useImperativeHandle(innerRef, () => ({ save, getContent: () => content.current }));

  // The room is the file id, which is identical for every peer of a share --
  // a recipient's own `id` is not. Vault files never go collaborative: their
  // server bytes are ciphertext.
  const documentName = resource && !resource.isInVault ? (resource.fileId ?? resource.id) : undefined;
  const name = me?.displayName || "Someone";

  return (
    // The window, as the design board has it: the formatting bar is a top bar
    // and the status line a bottom bar, with the canvas between them.
    <AdwToolbarView
      topBar={
        !isReadOnly ? (
          <EditorToolbar
            groups={groups}
            active={(published.active as Record<string, boolean>) ?? {}}
            enabled={(published.enabled as Record<string, boolean>) ?? {}}
            onRun={(id) => void editorRef.current?.runAction(id)}
          />
        ) : null
      }
      bottomBar={
        <GtkActionBar
          className={cn(
            "h-[34px] flex-row items-center gap-3 border-t px-3",
          )}
        >
          {status ? (
            <GtkBox className={cn("flex-row items-center gap-1.5")}>
              <GtkBox
                className={cn(
                  "size-[7px]",
                  status === "connected" ? "" : "",
                )}
              />
              <GtkLabel className={cn("")}>
                {status === "connected" ? "Connected" : status}
              </GtkLabel>
            </GtkBox>
          ) : null}
        </GtkActionBar>
      }
    >
      {/* See ExcalidrawEditor: measured in window coordinates. */}
      <View
        ref={domViewRef}
        style={{ flex: 1, minHeight: 0 }}
        onLayout={(event) => {
          log("layout (parent)", event.nativeEvent.layout);
          // measureInWindow is relative to the app's UIWindow, not the
          // screen -- so the window's own size is what says whether these
          // coordinates are on screen at all.
          domViewRef.current?.measureInWindow((x, y, width, height) =>
            log("layout (window)", {
              x,
              y,
              width,
              height,
              window: Dimensions.get("window"),
              screen: Dimensions.get("screen"),
            }),
          );
        }}
      >
      <MarkdownEditorDom
        ref={editorRef}
        content={initialContent}
        contentType={contentTypeFor(resource?.name)}
        driveId={driveId}
        isReadOnly={isReadOnly}
        theme={dark ? "dark" : "light"}
        yjsServerUrl={yjsServerUrl || undefined}
        accessToken={accessToken || undefined}
        documentName={documentName}
        userName={name}
        userColor={colorFor(name)}
        onUpdateContent={onUpdateContent}
        onStateUpdate={publish}
        onGroups={onGroups}
        onStatusChange={onStatusChange}
        dom={{ style: { flex: 1 } }}
      />
      </View>
    </AdwToolbarView>
  );
}
