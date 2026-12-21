import ExcalidrawView from "@plaatfm/preview-extension-excalidraw/components/ExcalidrawView";
import { defineApp } from "@plaatfm/extension-system/internal/app";

export default defineApp({
  setup: () => ({
    previewHandler: ExcalidrawView,
    appInfo: {
    name: "Excalidraw",
    icon: "resource-type-graphic",
    iconFillType: "fill",
    defaultExtension: "excalidraw",
    extensions: [
      {
        extension: "excalidraw",
        routeName: "preview",
        newFileMenu: { menuTitle: () => "Whiteboard" },
      },
    ],
  },
  }),
});
