import type { AppDefinition } from "@/extension-system/internal/app";
import adminSettings from "@/extensions/admin-settings";
import cast from "@/extensions/cast";
import copilot from "@/extensions/copilot";
import drawIo from "@/extensions/draw-io";
import epubReader from "@/extensions/epub-reader";
import excalidraw from "@/extensions/excalidraw";
import files from "@/extensions/files";
import office from "@/extensions/office";
import pdfViewer from "@/extensions/pdf-viewer";
import rcloneCrypt from "@/extensions/rclone-crypt";
import preview from "@/extensions/preview";
import remotion from "@/extensions/remotion";
import textEditor from "@/extensions/text-editor";
import userSettings from "@/extensions/user-settings";

/**
 * The internal apps, keyed by the id their config is listed under -- the key,
 * not the manifest, decides whose `applicationConfig` an app receives, as
 * upstream's bootstrap keys by the name config.json lists.
 *
 * Only apps are here. The runtime's own contributions (search, spaces, the
 * sidebar, the iframe-app loader) are core and register directly in builtin/.
 */
export const INTERNAL_APPS: Record<string, AppDefinition> = {
  files,
  // Keyed by its real app id: `registerApp` drops apps with an empty id, so
  // the text editor's claims never registered under "" (spec 13.5).
  "text-editor": textEditor,
  "pdf-viewer": pdfViewer,
  preview,
  "epub-reader": epubReader,
  "draw-io": drawIo,
  excalidraw,
  remotion,
  office,
  "rclone-crypt": rcloneCrypt,
  copilot,
  cast,
  "admin-settings": adminSettings,
  "user-settings": userSettings,
};
