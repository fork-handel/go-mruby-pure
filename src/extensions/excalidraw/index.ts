import { defineApp } from "@/extension-system/internal/app";

export default defineApp({
  setup: () => ({
    appInfo: {
    name: "Excalidraw",
    icon: "resource-type-graphic",
    iconFillType: "fill",
    defaultExtension: "excalidraw",
    extensions: [
      {
        extension: "excalidraw",
        routeName: "excalidraw",
        newFileMenu: { menuTitle: () => "Whiteboard" },
      },
    ],
  },
  }),
});
