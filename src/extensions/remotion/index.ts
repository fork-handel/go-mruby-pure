import { defineApp } from "@/extension-system/internal/app";

export default defineApp({
  setup: () => ({
    appInfo: {
    name: "Remotion",
    icon: "movie",
    color: "#0b84f3",
    defaultExtension: "remotion",
    extensions: [
      {
        extension: "remotion",
        routeName: "remotion",
        label: () => "Remotion Video",
        newFileMenu: { menuTitle: () => "Remotion Video" },
      },
    ],
  },
  }),
});
