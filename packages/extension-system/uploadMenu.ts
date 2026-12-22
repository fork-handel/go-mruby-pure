import type { ApplicationFileExtension } from "@plaatfm/extension-system/types";
import { creatableClaims } from "@plaatfm/core/utils/file_claims";
import { FILES_UPLOAD_ACTION_PREFIX } from "@plaatfm/core/constants";
import {
  APP_FILES_UPLOAD_MENU,
  APP_FILES_WHITESPACE_CONTEXT_ACTIONS,
} from "@plaatfm/extension-system/extension-points";
import { registerExtension, type Extension } from "@plaatfm/extension-system/extension-types";

/**
 * The + New entries derive from file-type claims, which only exist once
 * /app/list has answered, so they cannot be static. The office app re-runs
 * this when the server's app list lands.
 */
export function registerUploadMenu(claims: ApplicationFileExtension[]) {
  return registerExtension(
    {
      id: `${FILES_UPLOAD_ACTION_PREFIX}create-new-folder`,
      type: "menuItem",
      extensionPointIds: [APP_FILES_UPLOAD_MENU, APP_FILES_WHITESPACE_CONTEXT_ACTIONS],
      action: "file.navigate",
      args: ["/files/new-folder", {driveId: "{driveId}", path: "{path}"}],
      label: "Folder",
      icon: "folder",
      priority: 1,
      isEnabled: {context: "folder.canCreate", isTrue: true},
    },
    ...creatableClaims(claims).map(
      (claim): Extension => ({
        id: `${FILES_UPLOAD_ACTION_PREFIX}create-new-file-${claim.extension}`,
        type: "menuItem",
        extensionPointIds: [APP_FILES_UPLOAD_MENU],
        action: "file.navigate",
        args: ["/files/new-file", {driveId: "{driveId}", path: "{path}", extension: claim.extension, driveAlias: "{drive.alias}"}],
        label: claim.newFileMenu?.menuTitle() ?? claim.extension ?? "New file",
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
      action: "file.navigate",
      args: ["/files/new-shortcut", {driveId: "{driveId}", path: "{path}"}],
      label: "New shortcut",
      icon: "external-link",
      priority: 6,
      isEnabled: {context: "folder.canCreate", isTrue: true},
    },
  );
}
