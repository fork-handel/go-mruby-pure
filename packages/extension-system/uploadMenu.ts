import { creatableClaims, newFileMenuTitle } from "@/actions/newFile";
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
      type: "menuItem",
      extensionPointIds: [APP_FILES_UPLOAD_MENU],
      action: "file.create-new-folder",
      label: "Folder",
      icon: "folder",
      priority: 1,
      isEnabled: {context: "folder.canCreate", isTrue: true},
    },
    ...creatableClaims().map(
      (claim): Extension => ({
        id: `${FILES_UPLOAD_ACTION_PREFIX}create-new-file-${claim.extension}`,
        type: "menuItem",
        extensionPointIds: [APP_FILES_UPLOAD_MENU],
        action: `file.create-new-file.${claim.extension}`,
        label: newFileMenuTitle(claim),
        icon: "plus",
        priority: 2,
        isEnabled: {
          and: [
            { context: "folder.canCreate", isTrue: true },
            ...(claim.app?.startsWith("external-") ? [{ context: "folder.inVault", isFalse: true }] : []),
          ],
        },
      }),
    ),
    {
      id: `${FILES_UPLOAD_ACTION_PREFIX}create-new-shortcut`,
      type: "menuItem",
      extensionPointIds: [APP_FILES_UPLOAD_MENU],
      action: "file.create-new-shortcut",
      label: "New shortcut",
      icon: "external-link",
      priority: 6,
      isEnabled: {context: "folder.canCreate", isTrue: true},
    },
  );
}
