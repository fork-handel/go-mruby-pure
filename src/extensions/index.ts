import type { AppDefinition } from "@plaatfm/extension-system/internal/app";
import copilot from "@plaatfm/preview-extension-copilot";
import drawIo from "@plaatfm/preview-extension-draw-io";
import epubReader from "@plaatfm/preview-extension-epub-reader";
import excalidraw from "@plaatfm/preview-extension-excalidraw";
import pdfViewer from "@plaatfm/preview-extension-pdf-viewer";
import previewAudio from "@plaatfm/preview-extension-audio";
import previewImage from "@plaatfm/preview-extension-image";
import previewMotionPhoto from "@plaatfm/preview-extension-motion-photo";
import previewVideo from "@plaatfm/preview-extension-video";
import remotion from "@plaatfm/preview-extension-remotion";
import textEditor from "@plaatfm/preview-extension-text-editor";

/**
 * The internal apps, keyed by the id their config is listed under -- the key,
 * not the manifest, decides whose `applicationConfig` an app receives, as
 * upstream's bootstrap keys by the name config.json lists.
 *
 * Only apps are here. The runtime's own contributions (search, spaces, the
 * sidebar, the iframe-app loader) are core and register directly in builtin/.
 */
export const INTERNAL_APPS: Record<string, AppDefinition> = {
  // Keyed by its real app id: `registerApp` drops apps with an empty id, so
  // the text editor's claims never registered under "" (spec 13.5).
  "text-editor": textEditor,
  "pdf-viewer": pdfViewer,
  "preview-image": previewImage,
  "preview-video": previewVideo,
  "preview-audio": previewAudio,
  "preview-motion-photo": previewMotionPhoto,
  "epub-reader": epubReader,
  "draw-io": drawIo,
  excalidraw,
  remotion,
  copilot,
};
