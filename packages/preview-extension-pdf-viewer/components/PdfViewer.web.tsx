import { useEffect, useRef, useState } from "react";
import AdwSpinner from "@plaatfm/ui/AdwSpinner";
import { useExtensionBus } from "@plaatfm/extension-system/bus";
import { getSource } from "@plaatfm/core/client/useWebdavSource";
import { useFileObjectUrl } from "@plaatfm/core/queries/useFileSource";
import GtkBox from "@plaatfm/ui/GtkBox";
import GtkLabel from "@plaatfm/ui/GtkLabel";
import GtkButton from "@plaatfm/ui/GtkButton";
import type {Resource} from "@plaatfm/extension-system/types";


export default function PdfViewer({
  driveId,
  resource,
  onOpen,
}: {
  driveId: string;
  resource: Resource;
  onOpen?: (source: { uri: string; headers: Record<string, string> }) => void;
}) {
  const { subscribe } = useExtensionBus();
  const [serverUrl, setServerUrl] = useState<string | undefined>(undefined);
  useEffect(() => subscribe("server.changed", setServerUrl), []);
  const hostRef = useRef<HTMLElement | null>(null);
  const authed = serverUrl ? getSource(serverUrl, driveId, resource.path) : undefined;
  const objectUrl = useFileObjectUrl(authed);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !objectUrl) return;
    const embed = document.createElement("object");
    embed.data = objectUrl;
    embed.type = "application/pdf";
    embed.style.width = "100%";
    embed.style.height = "100%";
    host.appendChild(embed);
    return () => embed.remove();
  }, [objectUrl]);

  if (!objectUrl) {
    return (
      <GtkBox className="size-full items-center justify-center gap-4 p-8">
        <AdwSpinner />
        <GtkLabel className="text-center">{resource.name}</GtkLabel>
      </GtkBox>
    );
  }

  return (
    <GtkBox className="size-full">
      <GtkBox ref={hostRef as never} className="size-full" />
      {authed ? (
        <GtkButton
          accessibilityRole="button"
          accessibilityLabel={`Open ${resource.name}`}
          onPress={() => onOpen?.(authed)}
          className="absolute bottom-4 right-4 px-4 py-2"
        >
          <GtkLabel className="">Open PDF</GtkLabel>
        </GtkButton>
      ) : null}
    </GtkBox>
  );
}
