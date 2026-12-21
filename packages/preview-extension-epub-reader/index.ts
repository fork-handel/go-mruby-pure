import EpubReaderView from "@plaatfm/preview-extension-epub-reader/components/EpubReaderView";
import { defineApp } from "@plaatfm/extension-system/internal/app";

export default defineApp({
  setup: () => ({
    previewHandler: EpubReaderView,
    appInfo: {
    name: "Epub Reader",
    icon: "book-read",
    extensions: [
      {
        extension: "epub",
        routeName: "preview",
      },
    ],
  },
  }),
});
