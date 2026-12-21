import { GLOBAL_FILES_CONTEXT_ACTIONS } from "@plaatfm/extension-system/extension-points";
import { registerExtension } from "@plaatfm/extension-system/extension-types";
import { castResource, isCastAvailable, loadCastSdk } from "@/lib/cast/cast";
import { showMessage } from "@/store/messages_store";

/**
 * Registered by this file:
 *
 * com.github.opencloud-eu.cast.file-action  action  global.files.context-actions
 *
 * Chromecast is host functionality (src/lib/cast/), not an extension:
 * it claims no file type and owns no route — one action on a file,
 * contributed here in builtin style.
 */
export function registerCastExtensions() {
  // 'CC1AD845' is Google's default media receiver.
  loadCastSdk("CC1AD845");
  return registerExtension({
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
  });
}
