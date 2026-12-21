import { uploadMenuActions } from "@/actions/newFile";
import { createNewShortcutAction } from "@/actions/files";
import { FILES_UPLOAD_ACTION_PREFIX } from "@/constants";
import { APP_FILES_UPLOAD_MENU } from "@plaatfm/extension-system/extension-points";
import { registerExtension, type Extension } from "@plaatfm/extension-system/extension-types";

/**
 * The + New entries derive from file-type claims, which only exist once
 * /app/list has answered, so they cannot be static. The office app re-runs
 * this when the server's app list lands.
 */
export function registerUploadMenu() {
  return registerExtension(
    ...uploadMenuActions(createNewShortcutAction).map(
      (action): Extension => ({
        id: `${FILES_UPLOAD_ACTION_PREFIX}${action.id}`,
        type: "action",
        extensionPointIds: [APP_FILES_UPLOAD_MENU],
        action,
      }),
    ),
  );
}
