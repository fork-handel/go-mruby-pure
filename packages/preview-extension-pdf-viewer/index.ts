import PdfView from "@plaatfm/preview-extension-pdf-viewer/components/PdfView";
import { defineApp } from "@plaatfm/extension-system/internal/app";

export default defineApp({
  setup: () => ({
    previewHandler: PdfView,
    appInfo: {
    name: "PDF Viewer",
    icon: "resource-type-pdf",
    extensions: [
      {
        extension: "pdf",
        routeName: "preview",
        iconFillType: "fill",
      },
    ],
  },
  }),
});
