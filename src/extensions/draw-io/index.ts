import { defineApp } from "@/extension-system/internal/app";

export default defineApp({
  setup: () => ({
    appInfo: {
    name: "Draw.io",
    icon: "grid",
    color: "#EF6C00",
    defaultExtension: "drawio",
    extensions: [
      {
        extension: "drawio",
        routeName: "draw-io",
        newFileMenu: { menuTitle: () => "Draw.io document" },
      },
      {
        extension: "vsdx",
        routeName: "draw-io",
      },
    ],
  },
  }),
});
