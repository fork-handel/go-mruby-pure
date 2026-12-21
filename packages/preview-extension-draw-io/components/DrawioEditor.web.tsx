import { useEffect, useRef } from "react";
import {
  DEFAULT_DRAWIO_THEME,
  DEFAULT_DRAWIO_URL,
  drawioIframeSource,
} from "@plaatfm/preview-extension-draw-io/components/drawio";
import GtkBox from "@plaatfm/ui/GtkBox";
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
  const hostRef = useRef<HTMLElement | null>(null);
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const readyRef = useRef(false);
  const currentContentRef = useRef(currentContent);
  currentContentRef.current = currentContent;

  function urlHost() {
    const parsed = new URL(url);
    const host = `${parsed.protocol}//${parsed.hostname}`;
    return parsed.port ? `${host}:${parsed.port}` : host;
  }

  function send(payload: Record<string, unknown>) {
    frameRef.current?.contentWindow?.postMessage(JSON.stringify(payload), urlHost());
  }

  function loadCurrentContent() {
    send({ action: "load", xml: currentContentRef.current, autosave: true });
  }

  useEffect(() => {
    if (readyRef.current) send({ action: "status", modified: isDirty });
  }, [isDirty]);

  useEffect(() => {
    if (readyRef.current) loadCurrentContent();
  }, [resource]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const frame = document.createElement("iframe");
    frame.title = "Draw.io editor";
    frame.src = drawioIframeSource(url, theme, isReadOnly);
    frame.style.width = "100%";
    frame.style.height = "100%";
    frame.style.border = "0";
    frameRef.current = frame;
    host.appendChild(frame);

    function handleMessage(event: MessageEvent) {
      if (event.origin !== url || typeof event.data !== "string" || event.data.length === 0) return;
      const payload = JSON.parse(event.data);
      switch (payload?.event) {
        case "init":
          readyRef.current = true;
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
    }

    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("message", handleMessage);
      frameRef.current = null;
      readyRef.current = false;
      frame.remove();
    };
  }, [url, theme, isReadOnly]);

  return <GtkBox ref={hostRef as never} className="size-full" />;
}
