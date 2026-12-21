import CopilotView from "@plaatfm/preview-extension-copilot/components/CopilotView";
import { defineApp } from "@plaatfm/extension-system/internal/app";

/**
 * The AI canvas. The launcher in the header bar is runtime chrome and stays in
 * builtin/copilot.ts; this is the app that owns the `aicanvas` claim and the
 * route that opens one.
 */
export default defineApp({
  setup: () => ({
    previewHandler: CopilotView,
    appInfo: {
      name: "Copilot",
      icon: "chat-smile-ai",
      color: "#622a0f",
      defaultExtension: "aicanvas",
      extensions: [
        {
          extension: "aicanvas",
          routeName: "preview",
          label: () => "AI canvas",
          newFileMenu: { menuTitle: () => "AI canvas" },
        },
      ],
    },
  }),
});
