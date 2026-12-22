import { defineApp } from "@plaatfm/extension-system/internal/app";

/**
 * Video handler for the preview host. Claims its mime types for the
 * host's `preview` route — the same claim shape pdf-viewer uses.
 */
const MIME_TYPES = [
  "video/matroska",
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "video/x-matroska",
];

export default defineApp({
  setup: () => ({
    appInfo: {
      name: "Video Preview",
      icon: "eye",
      extensions: MIME_TYPES.map((mimeType) => ({
        mimeType,
        routeName: "preview",
        label: () => "Preview",
      })),
    },
  }),
});
