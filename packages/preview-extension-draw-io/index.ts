import DrawIoView from "@plaatfm/preview-extension-draw-io/components/DrawIoView";
import { defineApp } from "@plaatfm/extension-system/internal/app";

export default defineApp({
  setup: () => ({
    previewHandler: DrawIoView,
    appInfo: {
    name: "Draw.io",
    icon: "grid",
    color: "#EF6C00",
    defaultExtension: "drawio",
    extensions: [
      {
        extension: "drawio",
        routeName: "preview",
        newFileMenu: { menuTitle: () => "Draw.io document" },
      },
      {
        extension: "vsdx",
        routeName: "preview",
      },
    ],
  },
  }),
});
