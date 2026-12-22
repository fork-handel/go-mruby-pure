import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { Dimensions, View } from "react-native";
import { useColorScheme } from "react-native";
import AdwToolbarView from "@plaatfm/ui/AdwToolbarView";
import GtkActionBar from "@plaatfm/ui/GtkActionBar";
import GtkBox from "@plaatfm/ui/GtkBox";
import GtkLabel from "@plaatfm/ui/GtkLabel";
import { cn } from "@plaatfm/ui/cn";
import ExcalidrawCanvas from "@plaatfm/preview-extension-excalidraw/components/ExcalidrawCanvas";
import { debug } from "@plaatfm/ui/debug";
import { useServerUrl } from "@plaatfm/core/context/server";
import { useWebConfig } from "@plaatfm/core/utils/web_config";
import { getServerCredentials } from "@plaatfm/core/utils/credentials";
import type {Resource} from "@plaatfm/extension-system/types";


export type ExcalidrawEditorProps = {
  resource: Resource;
  currentContent: string;
  isReadOnly: boolean;
  onUpdateContent: (json: string) => void;
};

const log = debug("plaat:excalidraw");


export default function ExcalidrawEditor({
  resource,
  currentContent,
  isReadOnly,
  onUpdateContent,
}: ExcalidrawEditorProps) {
  const scheme = useColorScheme();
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
  const [status, setStatus] = useState<string | null>(null);
  /** The box the WebView fills, for measureInWindow. */
  const domViewRef = useRef<React.ComponentRef<typeof View>>(null);

  const update = useCallback(
    async (json: string) => onUpdateContent(json),
    [onUpdateContent],
  );
  const onStatusChange = useCallback(async (next: string) => setStatus(next), []);

  // The room is the file id, identical for every peer of a share. A vault
  // file never goes collaborative: its server bytes are ciphertext.
  const documentName = resource.isInVault ? undefined : (resource.fileId ?? resource.id);

  return (
    <AdwToolbarView
      bottomBar={
        status ? (
          <GtkActionBar
            className={cn(
              "h-[34px] flex-row items-center gap-1.5 border-t px-3",
            )}
          >
            <GtkBox
              className={cn(
                "size-[7px]",
                status === "connected" ? "" : "",
              )}
            />
            <GtkLabel className={cn("")}>
              {status === "connected" ? "Connected" : status}
            </GtkLabel>
          </GtkActionBar>
        ) : null
      }
    >
      {/* onLayout is parent-relative and so cannot say whether an ancestor
          pushed this off screen; measureInWindow gives the real position.
          This wrapper is `flex-1` like the canvas it holds, so it measures
          the same box. */}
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
      <ExcalidrawCanvas
        content={currentContent}
        isReadOnly={isReadOnly}
        theme={scheme === "dark" ? "dark" : "light"}
        yjsServerUrl={yjsServerUrl || undefined}
        accessToken={accessToken || undefined}
        documentName={documentName}
        onUpdateContent={update}
        onStatusChange={onStatusChange}
        dom={{ style: { flex: 1 } }}
      />
      </View>
    </AdwToolbarView>
  );
}
