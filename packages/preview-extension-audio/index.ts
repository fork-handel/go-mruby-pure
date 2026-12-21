import { defineApp } from "@plaatfm/extension-system/internal/app";

/**
 * Audio handler for the preview host. Claims its mime types for the
 * host's `preview` route — the same claim shape pdf-viewer uses.
 */
const MIME_TYPES = [
  "audio/flac",
  "audio/mpeg",
  "audio/ogg",
  "audio/wav",
  "audio/x-flac",
  "audio/x-wav",
];

export default defineApp({
  setup: () => ({
    appInfo: {
      name: "Audio Preview",
      icon: "eye",
      extensions: MIME_TYPES.map((mimeType) => ({
        mimeType,
        routeName: "preview",
        label: () => "Preview",
      })),
    },
  }),
});
