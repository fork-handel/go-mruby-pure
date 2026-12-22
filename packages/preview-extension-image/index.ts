import { defineApp } from "@plaatfm/extension-system/internal/app";
import type { Resource } from "@plaatfm/core/client/rest/webdav";

/**
 * Still-image handler for the preview host. The host route is
 * `preview` (extension-preview, soon src/); this app claims its mime
 * types for that route — the same claim shape pdf-viewer uses.
 */
const MIME_TYPES = [
  "image/avif",
  "image/gif",
  "image/heic",
  "image/heic-sequence",
  "image/heif",
  "image/heif-sequence",
  "image/jpeg",
  "image/png",
  "image/svg+xml",
  "image/tiff",
  "image/bmp",
  "image/webp",
  "image/x-ms-bmp",
];

/**
 * web-app-preview's `canOpen`: a raster image is shown as the server's scaled preview (which is how
 * HEIC/AVIF open at all), so it needs one. An SVG has no raster to scale and a vault file's bytes are
 * ciphertext the server cannot render -- both are shown as they are.
 */
const canOpen = (resource: Resource) =>
  resource.mime?.toLowerCase() === "image/svg+xml" || Boolean(resource.isInVault) || Boolean(resource.hasPreview);

export default defineApp({
  setup: () => ({
    appInfo: {
      name: "Image Preview",
      icon: "eye",
      extensions: MIME_TYPES.map((mimeType) => ({
        mimeType,
        routeName: "preview",
        label: () => "Preview",
        canOpen,
      })),
    },
  }),
});
