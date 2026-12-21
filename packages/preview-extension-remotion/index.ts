import RemotionView from "@plaatfm/preview-extension-remotion/components/RemotionView";
import { defineApp } from "@plaatfm/extension-system/internal/app";

export default defineApp({
  setup: () => ({
    previewHandler: RemotionView,
    appInfo: {
    name: "Remotion",
    icon: "movie",
    color: "#0b84f3",
    defaultExtension: "remotion",
    extensions: [
      {
        extension: "remotion",
        routeName: "preview",
        label: () => "Remotion Video",
        newFileMenu: { menuTitle: () => "Remotion Video" },
      },
    ],
  },
  }),
});
