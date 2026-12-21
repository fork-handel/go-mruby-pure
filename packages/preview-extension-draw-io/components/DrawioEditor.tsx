import { useEffect, useRef } from "react";
import { WebView } from "react-native-webview";
import {
  DEFAULT_DRAWIO_THEME,
  DEFAULT_DRAWIO_URL,
  drawioIframeSource,
} from "@plaatfm/preview-extension-draw-io/components/drawio";
import type {Resource} from "@plaatfm/extension-system/types";


export type DrawioEditorProps = {
  resource: Resource;
  currentContent: string;
  isReadOnly: boolean;
  isDirty: boolean;
  onUpdateContent: (xml: string) => void;
  onSave: () => void;
  onClose: () => void;
  url?: string;
  theme?: string;
};

const BRIDGE_SCRIPT = `
(function () {
  window.addEventListener("message", function (event) {
    if (typeof event.data === "string" && event.source === window && window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(event.data);
    }
  });
  true;
})();
`;

export default function DrawioEditor({
  resource,
  currentContent,
  isReadOnly,
  isDirty,
  onUpdateContent,
  onSave,
  onClose,
  url = DEFAULT_DRAWIO_URL,
  theme = DEFAULT_DRAWIO_THEME,
}: DrawioEditorProps) {
  const webviewRef = useRef<WebView>(null);
  const ready = useRef(false);
  const currentContentRef = useRef(currentContent);
  currentContentRef.current = currentContent;

  function send(payload: Record<string, unknown>) {
    const json = JSON.stringify(JSON.stringify(payload));
    webviewRef.current?.injectJavaScript(`window.postMessage(${json}, "*"); true;`);
  }

  function loadCurrentContent() {
    send({ action: "load", xml: currentContentRef.current, autosave: true });
  }

  useEffect(() => {
    if (ready.current) send({ action: "status", modified: isDirty });
  }, [isDirty]);

  useEffect(() => {
    if (ready.current) loadCurrentContent();
  }, [resource]);

  return (
    <WebView<object>
      ref={webviewRef}
      source={{ uri: drawioIframeSource(url, theme, isReadOnly) }}
      injectedJavaScriptBeforeContentLoaded={BRIDGE_SCRIPT}
      onMessage={({ nativeEvent }) => {
        if (!nativeEvent.data) return;
        const payload = JSON.parse(nativeEvent.data);
        switch (payload?.event) {
          case "init":
            ready.current = true;
            loadCurrentContent();
            break;
          case "autosave":
            onUpdateContent(payload.xml);
            break;
          case "save":
            onSave();
            break;
          case "exit":
            onClose();
            break;
        }
      }}
      style={{ flex: 1 }}
    />
  );
}
