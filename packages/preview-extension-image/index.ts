import { defineApp } from "@plaatfm/extension-system/internal/app";

/**
 * Still-image handler for the preview host. The host route is
 * `preview` (extension-preview, soon src/); this app claims its mime
 * types for that route — the same claim shape pdf-viewer uses.
 */
const MIME_TYPES = [
  "image/gif",
  "image/jpeg",
  "image/png",
  "image/svg+xml",
  "image/tiff",
  "image/bmp",
  "image/webp",
  "image/x-ms-bmp",
];

export default defineApp({
  setup: () => ({
    appInfo: {
      name: "Image Preview",
      icon: "eye",
      extensions: MIME_TYPES.map((mimeType) => ({
        mimeType,
        routeName: "preview",
        label: () => "Preview",
      })),
    },
  }),
});
