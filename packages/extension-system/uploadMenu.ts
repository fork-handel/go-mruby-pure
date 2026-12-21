import { creatableClaims } from "@/actions/newFile";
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
    {
      id: `${FILES_UPLOAD_ACTION_PREFIX}create-new-folder`,
      type: "appMenuItem",
      extensionPointIds: [APP_FILES_UPLOAD_MENU],
      action: "file.create-new-folder",
    },
    ...creatableClaims().map(
      (claim): Extension => ({
        id: `${FILES_UPLOAD_ACTION_PREFIX}create-new-file-${claim.extension}`,
        type: "appMenuItem",
        extensionPointIds: [APP_FILES_UPLOAD_MENU],
        action: `file.create-new-file.${claim.extension}`,
      }),
    ),
    {
      id: `${FILES_UPLOAD_ACTION_PREFIX}create-new-shortcut`,
      type: "appMenuItem",
      extensionPointIds: [APP_FILES_UPLOAD_MENU],
      action: "file.create-new-shortcut",
    },
  );
}
