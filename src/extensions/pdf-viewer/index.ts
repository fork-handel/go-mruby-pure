import { defineApp } from "@/extension-system/internal/app";

export default defineApp({
  setup: () => ({
    appInfo: {
    name: "PDF Viewer",
    icon: "resource-type-pdf",
    extensions: [
      {
        extension: "pdf",
        routeName: "pdf-viewer",
        iconFillType: "fill",
      },
    ],
  },
  }),
});
