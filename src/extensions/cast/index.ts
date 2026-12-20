// Chromecast. Claims no file type and owns no route: it is one action on a
// file, which is why the whole app is a context-actions contribution.
import { GLOBAL_FILES_CONTEXT_ACTIONS } from "@/extension-system/extension-points";
import { defineApp } from "@/extension-system/internal/app";
import { castResource, isCastAvailable, loadCastSdk } from "@/extensions/cast/cast";
import { showMessage } from "@/store/messages_store";

/**
 * Registered by this file:
 *
 * com.github.opencloud-eu.cast.file-action  action  global.files.context-actions
 */
export default defineApp({
  setup: ({ applicationConfig }) => ({
    appInfo: {
      name: "Cast",
      icon: "cast",
      iconFillType: "line",
    },
    // 'CC1AD845' is Google's default media receiver.
    initialize: () => loadCastSdk(String(applicationConfig?.receiverApplicationId ?? "CC1AD845")),
    extensions: [
      {
        id: "com.github.opencloud-eu.cast.file-action",
        type: "action",
        extensionPointIds: [GLOBAL_FILES_CONTEXT_ACTIONS],
        action: {
          id: "cast",
          label: "Cast",
          icon: "cast",
          isEnabled: ({ resources }) =>
            isCastAvailable() &&
            resources.length === 1 &&
            resources[0].type === "file" &&
            !!resources[0].downloadURL,
          run: async ({ resources }) => {
            try {
              await castResource(resources[0]);
            } catch (error) {
              showMessage({ title: "Could not cast", desc: (error as Error).message });
            }
          },
        },
      },
    ],
  }),
});
