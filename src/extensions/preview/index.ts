import { APP_PREVIEW_TOOLBAR_ACTIONS } from "@/extension-system/extension-points";
import { defineApp } from "@/extension-system/internal/app";

/**
 * Ported from web-app-preview/src/index.ts and mimeTypes.ts — the media
 * viewer. It claims by mime type rather than extension, so anything the
 * server reports as one of these opens here instead of downloading, and it
 * hosts the toolbar slot its own screen fills.
 */
const MIME_TYPES = [
  "audio/flac",
  "audio/mpeg",
  "audio/ogg",
  "audio/wav",
  "audio/x-flac",
  "audio/x-wav",
  "image/gif",
  "image/jpeg",
  "image/png",
  "image/svg+xml",
  "image/tiff",
  "image/bmp",
  "image/webp",
  "image/x-ms-bmp",
  "video/mp4",
  "video/quicktime",
  "video/webm",
];

export default defineApp({
  setup: () => ({
    appInfo: {
      name: "Preview",
      icon: "eye",
      extensions: MIME_TYPES.map((mimeType) => ({
        mimeType,
        routeName: "preview",
        label: () => "Preview",
      })),
    },
  }),
});
