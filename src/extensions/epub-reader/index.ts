import { defineApp } from "@/extension-system/internal/app";

export default defineApp({
  setup: () => ({
    appInfo: {
    name: "Epub Reader",
    icon: "book-read",
    extensions: [
      {
        extension: "epub",
        routeName: "epub-reader",
      },
    ],
  },
  }),
});
