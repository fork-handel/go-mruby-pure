import { GLOBAL_FILES_CONTEXT_ACTIONS } from "@plaatfm/extension-system/extension-points";
import { registerExtension } from "@plaatfm/extension-system/extension-types";
import { loadCastSdk } from "@/lib/cast/cast";

/**
 * Registered by this file:
 *
 * com.github.opencloud-eu.cast.file-action  menuItem     global.files.context-actions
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
    type: "menuItem",
    extensionPointIds: [GLOBAL_FILES_CONTEXT_ACTIONS],
    action: "file.cast",
        args: ["{resources.0.value}"],
    label: "Cast",
    icon: "cast",
    isEnabled: {and: [{context: "capabilities.canCast", isTrue: true}, {context: "resources.length", equals: 1}, {context: "resources.0.type", equals: "file"}, {context: "resources.0.hasDownloadURL", isTrue: true}]},
  });
}
