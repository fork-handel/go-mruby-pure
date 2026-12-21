import {
  APP_ADMIN_SETTINGS_SPACES_BATCH_ACTIONS,
  APP_ADMIN_SETTINGS_SPACES_CONTEXT_ACTIONS,
  APP_ADMIN_SETTINGS_SPACES_CREATE,
  APP_ADMIN_SETTINGS_SPACES_SIDEBAR_ACTIONS,
  APP_FILES_SIDEBAR_ACTIONS,
  GLOBAL_FILES_BATCH_ACTIONS,
  GLOBAL_FILES_CONTEXT_ACTIONS,
  GLOBAL_FILES_RESOURCE_TABLE_ACTIONS,
} from "@plaatfm/extension-system/extension-points";
import {
  FILES_SPACES_ACTION_CREATE,
  FILES_SPACES_BATCH_ACTION_DELETE,
  FILES_SPACES_BATCH_ACTION_DISABLE,
  FILES_SPACES_BATCH_ACTION_DUPLICATE,
  FILES_SPACES_BATCH_ACTION_EDIT_QUOTA,
  FILES_SPACES_BATCH_ACTION_RESTORE,
  FILES_SPACES_CONTEXT_ACTION_DELETE_SPACE_IMAGE,
  FILES_SPACES_CONTEXT_ACTION_EDIT_DESCRIPTION,
  FILES_SPACES_CONTEXT_ACTION_EDIT_README_CONTENT,
  FILES_SPACES_CONTEXT_ACTION_LOCK_VAULT,
  FILES_SPACES_CONTEXT_ACTION_NAVIGATE_TO_TRASH,
  FILES_SPACES_CONTEXT_ACTION_RENAME,
  FILES_SPACES_CONTEXT_ACTION_SET_SPACE_ICON,
  FILES_SPACES_CONTEXT_ACTION_SET_SPACE_IMAGE,
  FILES_SPACES_CONTEXT_ACTION_SHOW_MEMBERS,
  FILES_SPACES_CONTEXT_ACTION_UNLOCK_VAULT,
  FILES_SPACES_CONTEXT_ACTION_UPLOAD_SPACE_IMAGE,
} from "@/constants";
import { SPACE_ACTIONS } from "@/actions/spaces";
import { FILE_ACTIONS } from "@/actions/files";
import type { FileAction } from "@/actions/types";
import { registerExtension, type Extension } from "@plaatfm/extension-system/extension-types";

/**
 * Transcribed from web-app-files/src/composables/extensions/useSpaceActions.ts.
 * Nothing registered SPACE_ACTIONS anywhere before this file existed, which is
 * why the five admin/space extension points were declared but empty.
 *
 * Ids are OpenCloud's verbatim. `action` names this port's SPACE_ACTIONS entry;
 * four of web's registrations have no counterpart here yet and are listed at
 * the bottom rather than registered as stubs.
 */
const CTX = GLOBAL_FILES_CONTEXT_ACTIONS;
const BATCH = GLOBAL_FILES_BATCH_ACTIONS;
const SIDEBAR = APP_FILES_SIDEBAR_ACTIONS;
const TABLE = GLOBAL_FILES_RESOURCE_TABLE_ACTIONS;
const ADMIN_CTX = APP_ADMIN_SETTINGS_SPACES_CONTEXT_ACTIONS;
const ADMIN_SIDEBAR = APP_ADMIN_SETTINGS_SPACES_SIDEBAR_ACTIONS;
const ADMIN_BATCH = APP_ADMIN_SETTINGS_SPACES_BATCH_ACTIONS;

/** The six points web's space batch actions appear at, in its order. */
const BATCH_POINTS = [CTX, BATCH, SIDEBAR, ADMIN_CTX, ADMIN_SIDEBAR, ADMIN_BATCH];

const REGISTRATIONS: { id: string; action: string; points: string[] }[] = [
  { id: FILES_SPACES_ACTION_CREATE, action: "space-create", points: [APP_ADMIN_SETTINGS_SPACES_CREATE] },
  { id: FILES_SPACES_CONTEXT_ACTION_SHOW_MEMBERS, action: "space-members", points: [CTX] },
  { id: FILES_SPACES_CONTEXT_ACTION_RENAME, action: "space-rename", points: [CTX, TABLE, SIDEBAR, ADMIN_CTX, ADMIN_SIDEBAR] },
  { id: FILES_SPACES_CONTEXT_ACTION_EDIT_README_CONTENT, action: "space-edit-readme", points: [CTX, SIDEBAR] },
  { id: FILES_SPACES_CONTEXT_ACTION_EDIT_DESCRIPTION, action: "space-edit-description", points: [CTX, SIDEBAR, ADMIN_CTX, ADMIN_SIDEBAR] },
  { id: FILES_SPACES_CONTEXT_ACTION_UPLOAD_SPACE_IMAGE, action: "space-upload-image", points: [SIDEBAR] },
  { id: FILES_SPACES_CONTEXT_ACTION_SET_SPACE_ICON, action: "space-set-icon", points: [SIDEBAR] },
  { id: FILES_SPACES_CONTEXT_ACTION_SET_SPACE_IMAGE, action: "space-set-image", points: [CTX] },
  { id: FILES_SPACES_CONTEXT_ACTION_DELETE_SPACE_IMAGE, action: "space-delete-image", points: [SIDEBAR] },
  { id: FILES_SPACES_CONTEXT_ACTION_NAVIGATE_TO_TRASH, action: "navigate-to-trash", points: [CTX, SIDEBAR] },
  { id: FILES_SPACES_BATCH_ACTION_DUPLICATE, action: "space-duplicate", points: BATCH_POINTS },
  { id: FILES_SPACES_BATCH_ACTION_EDIT_QUOTA, action: "space-edit-quota", points: BATCH_POINTS },
  { id: FILES_SPACES_BATCH_ACTION_RESTORE, action: "space-restore", points: BATCH_POINTS },
  { id: FILES_SPACES_BATCH_ACTION_DELETE, action: "space-delete", points: BATCH_POINTS },
  { id: FILES_SPACES_BATCH_ACTION_DISABLE, action: "space-disable", points: BATCH_POINTS },
];

/**
 * web has space-scoped vault actions (useSpaceActionsLockVault/UnlockVault);
 * this port has one pair, on the file catalogue, and a space root is a folder
 * as far as they are concerned — so the same actions are registered under
 * web's space ids.
 */
const VAULT_REGISTRATIONS: { id: string; action: string }[] = [
  { id: FILES_SPACES_CONTEXT_ACTION_LOCK_VAULT, action: "vault-lock" },
  { id: FILES_SPACES_CONTEXT_ACTION_UNLOCK_VAULT, action: "vault-unlock" },
];

/**
 * web's remaining space registrations are covered: duplicate, delete-image and
 * set-image are ported (actions/spaces.ts), and edit-space-image-menu is the
 * cropper menu this port has no cropper for (see SpaceImageModal.tsx).
 */
function extensionFor(
  id: string,
  action: FileAction | undefined,
  points: string[],
): Extension | undefined {
  if (!action) return undefined;
  return {
    id,
    type: "action",
    extensionPointIds: points,
    action,
  };
}

export function registerSpaceExtensions() {
  const extensions = [
    ...REGISTRATIONS.map((r) =>
      extensionFor(r.id, SPACE_ACTIONS.find((a) => a.id === r.action), r.points),
    ),
    ...VAULT_REGISTRATIONS.map((r) =>
      extensionFor(r.id, FILE_ACTIONS.find((a) => a.id === r.action), [CTX, SIDEBAR]),
    ),
  ].filter((e): e is Extension => !!e);

  return registerExtension(...extensions);
}
