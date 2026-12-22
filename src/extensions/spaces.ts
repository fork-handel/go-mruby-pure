import {
  APP_ADMIN_SETTINGS_SPACES_BATCH_ACTIONS,
  APP_ADMIN_SETTINGS_SPACES_CONTEXT_ACTIONS,
  APP_ADMIN_SETTINGS_SPACES_CREATE,
  APP_ADMIN_SETTINGS_SPACES_SIDEBAR_ACTIONS,
  APP_FILES_SIDEBAR_ACTIONS,
  GLOBAL_FILES_BATCH_ACTIONS,
  GLOBAL_FILES_CONTEXT_ACTIONS,
  GLOBAL_FILES_RESOURCE_TABLE_ACTIONS,
  GLOBAL_SPACES_BATCH_ACTIONS,
  GLOBAL_SPACES_CREATE_ACTIONS,
  GLOBAL_SPACES_SIDEBAR_ACTIONS,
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
} from "@plaatfm/core/constants";
import {
  registerExtension,
  type Extension,
  type MenuItemExtension,
} from "@plaatfm/extension-system/extension-types";

type Registration = Omit<MenuItemExtension, "type" | "extensionPointIds"> & { points: string[] };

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
const SPACES_BATCH = GLOBAL_SPACES_BATCH_ACTIONS;
const SPACES_SIDEBAR = GLOBAL_SPACES_SIDEBAR_ACTIONS;
const ADMIN_CTX = APP_ADMIN_SETTINGS_SPACES_CONTEXT_ACTIONS;
const ADMIN_SIDEBAR = APP_ADMIN_SETTINGS_SPACES_SIDEBAR_ACTIONS;
const ADMIN_BATCH = APP_ADMIN_SETTINGS_SPACES_BATCH_ACTIONS;

/** The six points web's space batch actions appear at, in its order. */
const BATCH_POINTS = [CTX, BATCH, SPACES_BATCH, SIDEBAR, SPACES_SIDEBAR, ADMIN_CTX, ADMIN_SIDEBAR, ADMIN_BATCH];

const REGISTRATIONS: Registration[] = [
  { id: FILES_SPACES_ACTION_CREATE, action: "file.navigate", args: ["/files/spaces-new"], label: "New Space", icon: "plus", priority: 0, points: [APP_ADMIN_SETTINGS_SPACES_CREATE, GLOBAL_SPACES_CREATE_ACTIONS] },
  { id: FILES_SPACES_CONTEXT_ACTION_SHOW_MEMBERS, action: "space.members", label: "Members", icon: "users", priority: 60, isEnabled: {context: "space.canShare", isTrue: true}, points: [CTX] },
  { id: FILES_SPACES_CONTEXT_ACTION_RENAME, action: "file.navigate", args: ["/files/spaces-rename", {driveId: "{drive.id}", name: "{drive.name}"}], label: "Rename", icon: "pencil", priority: 10, isEnabled: {context: "space.canRename", isTrue: true}, points: [CTX, TABLE, SIDEBAR, SPACES_SIDEBAR, ADMIN_CTX, ADMIN_SIDEBAR] },
  { id: FILES_SPACES_CONTEXT_ACTION_EDIT_README_CONTENT, action: "space.edit-readme", args: ["{drive.id}", "{drive.alias}"], label: "Edit description", icon: "file-text", priority: 21, isEnabled: {context: "space.canEditReadme", isTrue: true}, points: [CTX, SIDEBAR, SPACES_SIDEBAR] },
  { id: FILES_SPACES_CONTEXT_ACTION_EDIT_DESCRIPTION, action: "file.navigate", args: ["/files/spaces-description", {driveId: "{drive.id}", name: "{drive.name}", description: "{drive.description}"}], label: "Edit subtitle", icon: "heading-2", priority: 20, isEnabled: {context: "space.canEditDescription", isTrue: true}, points: [CTX, SIDEBAR, SPACES_SIDEBAR, ADMIN_CTX, ADMIN_SIDEBAR] },
  { id: FILES_SPACES_CONTEXT_ACTION_UPLOAD_SPACE_IMAGE, action: "file.navigate", args: ["/files/spaces-image", {driveId: "{drive.id}", mode: "upload"}], label: "Set image", icon: "image-plus", priority: 22, isEnabled: {context: "space.canEditImage", isTrue: true}, points: [SIDEBAR, SPACES_SIDEBAR] },
  { id: FILES_SPACES_CONTEXT_ACTION_SET_SPACE_ICON, action: "file.navigate", args: ["/files/spaces-emoji", {driveId: "{drive.id}"}], label: "Set icon", icon: "smile", priority: 23, isEnabled: {context: "space.canEditImage", isTrue: true}, points: [SIDEBAR, SPACES_SIDEBAR] },
  { id: FILES_SPACES_CONTEXT_ACTION_SET_SPACE_IMAGE, action: "file.navigate", args: ["/files/spaces-image", {driveId: "{driveId}", mode: "existing", sourceDriveId: "{driveId}", sourcePath: "{resources.0.path}", resourceName: "{resources.0.name}", mime: "{resources.0.mime}"}], label: "Set as space image", icon: "image", priority: 24, isEnabled: {and: [{context: "resources.length", equals: 1}, {context: "resources.0.type", equals: "file"}, {context: "resources.0.isPreviewableImage", isTrue: true}, {context: "space.canEditImage", isTrue: true}]}, points: [CTX] },
  { id: FILES_SPACES_CONTEXT_ACTION_DELETE_SPACE_IMAGE, action: "file.navigate", args: ["/confirm", {message: "Delete »{drive.name}« image?", confirmLabel: "Delete", destructive: true, action: "space.delete-image", args: ["{drive.id}"], failed: "Failed to delete space image", succeeded: "Space image was deleted successfully"}], label: "Delete image", icon: "image-off", priority: 25, isEnabled: {and: [{context: "drive.hasImage", isTrue: true}, {context: "space.canEditImage", isTrue: true}]}, points: [SIDEBAR, SPACES_SIDEBAR] },
  { id: FILES_SPACES_CONTEXT_ACTION_NAVIGATE_TO_TRASH, action: "file.navigate", args: ["/files/trash/{drive.alias}"], label: "Open trash bin", icon: "trash-2", priority: 95, isEnabled: {and: [{or: [{context: "drive.isPersonal", isTrue: true}, {context: "drive.isProject", isTrue: true}]}, {context: "drive.isDisabled", isFalse: true}]}, points: [CTX, SIDEBAR, SPACES_SIDEBAR] },
  { id: FILES_SPACES_BATCH_ACTION_DUPLICATE, action: "space.duplicate", args: ["{drive.value}"], label: "Duplicate", icon: "folders", priority: 26, isEnabled: {and: [{context: "drive.hasId", isTrue: true}, {context: "drive.isProject", isTrue: true}, {context: "drive.isDisabled", isFalse: true}]}, points: BATCH_POINTS },
  { id: FILES_SPACES_BATCH_ACTION_EDIT_QUOTA, action: "file.navigate", args: ["/files/spaces-quota", {driveId: "{drive.id}"}], label: "Edit quota", icon: "cloud", priority: 30, isEnabled: {context: "space.canEditQuota", isTrue: true}, points: BATCH_POINTS },
  { id: FILES_SPACES_BATCH_ACTION_RESTORE, action: "file.navigate", args: ["/confirm", {message: "Enable Space »{drive.name}«? It can be accessed again.", confirmLabel: "Enable", action: "space.restore", args: ["{drive.id}", "{drive.name}"], failed: "Failed to enable space", succeeded: "Space was enabled successfully"}], label: "Enable", icon: "circle-play", priority: 41, isEnabled: {context: "space.canRestore", isTrue: true}, points: BATCH_POINTS },
  { id: FILES_SPACES_BATCH_ACTION_DELETE, action: "file.navigate", args: ["/confirm", {message: "Delete Space »{drive.name}«? This action cannot be undone.", confirmLabel: "Delete", destructive: true, action: "space.delete", args: ["{drive.id}"], failed: "Failed to delete space", succeeded: "Space was deleted successfully"}], label: "Delete", icon: "trash-2", priority: 50, isEnabled: {context: "space.canBeDeleted", isTrue: true}, points: BATCH_POINTS },
  { id: FILES_SPACES_BATCH_ACTION_DISABLE, action: "file.navigate", args: ["/confirm", {message: "Disable Space »{drive.name}«? It can no longer be accessed.", confirmLabel: "Disable", action: "space.disable", args: ["{drive.id}"], failed: "Failed to disable space", succeeded: "Space was disabled successfully"}], label: "Disable", icon: "circle-stop", priority: 40, isEnabled: {context: "space.canDisable", isTrue: true}, points: BATCH_POINTS },
];

/**
 * web has space-scoped vault actions (useSpaceActionsLockVault/UnlockVault);
 * this port has one pair, on the file catalogue, and a space root is a folder
 * as far as they are concerned — so the same actions are registered under
 * web's space ids.
 */
const VAULT_REGISTRATIONS: Omit<Registration, "points">[] = [
  { id: FILES_SPACES_CONTEXT_ACTION_LOCK_VAULT, action: "vault.lock", label: "Lock vault", icon: "lock", priority: 83, category: "tertiary", isEnabled: {and: [{context: "vault.isRoot", isTrue: true}, {context: "app.vault.unlocked", isTrue: true}]} },
  { id: FILES_SPACES_CONTEXT_ACTION_UNLOCK_VAULT, action: "file.navigate", args: ["/files/vault-unlock", {root: "{vault.root}"}], label: "Unlock vault", icon: "lock-open", priority: 84, category: "tertiary", isEnabled: {and: [{context: "vault.isRoot", isTrue: true}, {context: "app.vault.unlocked", isFalse: true}]} },
];

/**
 * web's remaining space registrations are covered: duplicate, delete-image and
 * set-image are ported (actions/spaces.ts), and edit-space-image-menu is the
 * cropper menu this port has no cropper for (see SpaceImageModal.tsx).
 */
function extensionFor({ points, ...rest }: Registration): Extension {
  return { type: "menuItem", extensionPointIds: points, ...rest };
}

export function registerSpaceExtensions() {
  const extensions = [
    ...REGISTRATIONS.map(extensionFor),
    ...VAULT_REGISTRATIONS.map((r) => extensionFor({ ...r, points: [CTX, SIDEBAR, SPACES_SIDEBAR] })),
  ];

  return registerExtension(...extensions);
}
