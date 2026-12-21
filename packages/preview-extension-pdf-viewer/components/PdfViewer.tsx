import { useEffect, useState } from "react";
import AdwSpinner from "@plaatfm/ui/AdwSpinner";
import Pdf from "react-native-pdf";
import { useExtensionBus } from "@plaatfm/extension-system/bus";
import { getSource } from "@/api/useWebdavSource";
import GtkBox from "@plaatfm/ui/GtkBox";
import GtkImage from "@plaatfm/ui/GtkImage";
import GtkLabel from "@plaatfm/ui/GtkLabel";
import GtkButton from "@plaatfm/ui/GtkButton";
import type {Resource} from "@plaatfm/extension-system/types";


/**
 * The native half of the PDF viewer (Metro loads `PdfViewer.web.tsx` instead
 * when bundling for web, where the browser's own engine renders it).
 *
 * Ported from web-app-pdf-viewer/src/App.vue, which hands the file to the
 * browser's PDF engine and shows `pdf-viewer-fallback` only when that fails.
 * Native has no such engine, so this renders with react-native-pdf, wired the
 * way expo/examples' `with-pdf` does — plus `headers`, which its `source`
 * takes directly (README's props table), so the dav source's authenticated
 * pair goes straight in with no blob round-trip. Its fallback branch is Vue's:
 * shown only on a real load error.
 */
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
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const authed = serverUrl ? getSource(serverUrl, driveId, resource.path) : undefined;

  if (!authed || error) {
    return (
      <GtkBox className="size-full items-center justify-center gap-4 p-8">
        <GtkImage name="file-text" className="" />
        <GtkLabel className="text-center">{resource.name}</GtkLabel>
        <GtkLabel className="text-center">
          {error ?? "No active server."}
        </GtkLabel>
        {authed ? (
          <GtkButton
            accessibilityRole="button"
            accessibilityLabel={`Open ${resource.name}`}
            onPress={() => onOpen?.(authed)}
            className="px-4 py-2"
          >
            <GtkLabel className="">Open PDF</GtkLabel>
          </GtkButton>
        ) : null}
      </GtkBox>
    );
  }

  return (
    <GtkBox className="size-full">
      <Pdf
        // `cache` lets blob-util reuse the downloaded file across page turns;
        // the etag is in the name so a changed file isn't served stale.
        source={{ uri: authed.uri, headers: authed.headers, cache: true, cacheFileName: `${resource.id}-${resource.etag ?? ""}` }}
        trustAllCerts={false}
        onLoadComplete={() => setLoading(false)}
        onError={(e: Error) => setError(e.message || "This PDF could not be displayed.")}
        style={{ flex: 1, width: "100%" }}
      />
      {loading ? (
        <GtkBox className="absolute inset-0 items-center justify-center">
          <AdwSpinner />
        </GtkBox>
      ) : null}
    </GtkBox>
  );
}
