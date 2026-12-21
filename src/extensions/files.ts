import {
  APP_ADMIN_SETTINGS_SPACES_CONTEXT_ACTIONS,
  APP_FILES_FOLDER_VIEWS_FAVORITES,
  APP_FILES_FOLDER_VIEWS_FOLDER,
  APP_FILES_FOLDER_VIEWS_PROJECT_SPACES,
  APP_FILES_FOLDER_VIEWS_SEARCH,
  APP_FILES_FOLDER_VIEWS_SHARED_VIA_LINK,
  APP_FILES_FOLDER_VIEWS_SHARED_WITH_ME,
  APP_FILES_FOLDER_VIEWS_SHARED_WITH_OTHERS,
  APP_FILES_FOLDER_VIEWS_TRASH,
  APP_FILES_FOLDER_VIEWS_TRASH_OVERVIEW,
  APP_FILES_QUICK_ACTIONS,
  APP_FILES_SIDEBAR_ACTIONS,
  APP_FILES_TRASH_QUICK_ACTIONS,
  APP_FILES_UPLOAD_MENU,
  APP_NAVITEMS,
  APP_PREVIEW_TOOLBAR_ACTIONS,
  APP_RUNTIME_FLOATING_ACTION,
  APP_RUNTIME_PRIMARY_ACTION,
  GLOBAL_FILES_BATCH_ACTIONS,
  GLOBAL_FILES_CONTEXT_ACTIONS,
  GLOBAL_FILES_DEFAULT_ACTION_FALLBACK,
  GLOBAL_FILES_RESOURCE_INDICATOR,
  GLOBAL_FILES_RESOURCE_TABLE_ACTIONS,
  GLOBAL_FILES_SIDEBAR,
} from "@plaatfm/extension-system/extension-points";
import FilesFab from "@/components/logged_in/files/FilesFab";
import FilesNewButton from "@/components/logged_in/files/FilesNewButton";
import ResourceTable from "@/components/logged_in/files/ResourceTable";
import ResourceTiles from "@/components/logged_in/files/ResourceTiles";
import ActivitiesPanel from "@/components/logged_in/files/sidebar/ActivitiesPanel";
import AudioMetaPanel from "@/components/logged_in/files/sidebar/AudioMetaPanel";
import ExifPanel from "@/components/logged_in/files/sidebar/ExifPanel";
import FileActions from "@/components/logged_in/files/sidebar/FileActions";
import FileDetails from "@/components/logged_in/files/sidebar/FileDetails";
import FileDetailsMultiple from "@/components/logged_in/files/sidebar/FileDetailsMultiple";
import FileVersions from "@/components/logged_in/files/sidebar/FileVersions";
import NoSelection from "@/components/logged_in/files/sidebar/NoSelection";
import SharesPanel from "@/components/logged_in/files/sidebar/SharesPanel";
import TrashNoSelection from "@/components/logged_in/files/sidebar/TrashNoSelection";
import {
  copyAction,
  copyPermanentLinkAction,
  createNewShortcutAction,
  createSpaceFromResourceAction,
  deleteFileAction,
  disableSyncAction,
  downloadArchiveAction,
  downloadFileAction,
  enableSyncAction,
  fallbackToDownloadAction,
  favoriteAction,
  moveAction,
  navigateAction,
  openShortcutAction,
  renameAction,
  restoreAction,
  showDetailsAction,
  showSharesAction,
  toggleHideShareAction,
  vaultLockAction,
  vaultUnlockAction,
} from "@/actions/files";
import {
  trashDeletePermanentlyAction,
  trashEmptyAction,
  trashRestoreAction,
} from "@/actions/trash";
import {
  FILES_CONTEXT_ACTION_COPY,
  FILES_CONTEXT_ACTION_CREATE_SPACE_FROM_RESOURCE,
  FILES_CONTEXT_ACTION_DELETE_FILE,
  FILES_CONTEXT_ACTION_DELETE_FILE_PERMANENT,
  FILES_CONTEXT_ACTION_DISABLE_SYNC,
  FILES_CONTEXT_ACTION_DOWNLOAD_ARCHIVE,
  FILES_CONTEXT_ACTION_DOWNLOAD_FILE,
  FILES_CONTEXT_ACTION_DOWNLOAD_FILE_FALLBACK,
  FILES_CONTEXT_ACTION_ENABLE_SYNC,
  FILES_CONTEXT_ACTION_FAVORITE,
  FILES_CONTEXT_ACTION_LOCK_VAULT,
  FILES_CONTEXT_ACTION_MOVE,
  FILES_CONTEXT_ACTION_NAVIGATE,
  FILES_CONTEXT_ACTION_OPEN_SHORTCUT,
  FILES_CONTEXT_ACTION_RENAME,
  FILES_CONTEXT_ACTION_RESTORE_FILE,
  FILES_CONTEXT_ACTION_TOGGLE_HIDE_SHARE,
  FILES_CONTEXT_ACTION_UNLOCK_VAULT,
  FILES_FLOATING_ACTION_BUTTON,
  FILES_FOLDER_VIEW_RESOURCE_TABLE,
  FILES_FOLDER_VIEW_RESOURCE_TABLE_CONDENSED,
  FILES_FOLDER_VIEW_RESOURCE_TILES,
  FILES_QUICK_ACTION_COLLABORATOR,
  FILES_QUICK_ACTION_QUICKLINK,
  FILES_SIDEBAR_ACTION_DETAILS,
  FILES_SIDEBAR_PANEL_PREFIX,
  FILES_TRASH_ACTION_PREFIX,
  FILES_UPLOAD_ACTION_PREFIX,
  FILES_VAULT_INDICATOR_LOCKED,
  FILES_VAULT_INDICATOR_UNLOCKED,
} from "@/constants";
import { inFilesApp } from "@/components/logged_in/files/inFilesApp";

import { registerExtension, type Extension } from "@plaatfm/extension-system/extension-types";
import { registerUploadMenu } from "@plaatfm/extension-system/uploadMenu";

/**
 * The files host's own registrations: nav, folder views, sidebar panels,
 * catalogue actions, indicators and primary/floating actions. The files
 * browser is host code (src/app/(logged_in)/(home)/files/), not an
 * extension — this builtin is the host announcing its defaults.
 */
export function registerFilesExtensions() {
  const disposeUpload = registerUploadMenu();
  const extensions: Extension[] = [
      {
        id: "app.files.nav.personal",
        type: "sidebarNav",
        extensionPointIds: [APP_NAVITEMS],
        isVisible: inFilesApp,
        label: () => "Personal",
        icon: "folder-open",
        href: "/files/spaces/personal",
        priority: 10,
      },
      {
        id: "app.files.nav.favorites",
        type: "sidebarNav",
        extensionPointIds: [APP_NAVITEMS],
        isVisible: inFilesApp,
        label: () => "Favorites",
        icon: "star",
        href: "/files/favorites",
        priority: 20,
      },
      {
        id: "app.files.nav.shares",
        type: "sidebarNav",
        extensionPointIds: [APP_NAVITEMS],
        isVisible: inFilesApp,
        label: () => "Shares",
        icon: "share-2",
        href: "/files/shares",
        activeFor: [
          "/files/spaces/share",
          "/files/spaces/ocm-share",
        ],
        priority: 30,
      },
      {
        id: "app.files.nav.spaces",
        type: "sidebarNav",
        extensionPointIds: [APP_NAVITEMS],
        isVisible: inFilesApp,
        label: () => "Spaces",
        icon: "grid-2x2",
        href: "/files/spaces/projects",
        activeFor: ["/files/spaces/project"],
        priority: 40,
      },
      {
        id: "app.files.nav.trash",
        type: "sidebarNav",
        extensionPointIds: [APP_NAVITEMS],
        isVisible: inFilesApp,
        label: () => "Deleted files",
        icon: "trash-2",
        href: "/files/trash/overview",
        activeFor: ["/files/trash"],
        priority: 50,
      },
      {
        id: FILES_FOLDER_VIEW_RESOURCE_TABLE_CONDENSED,
        type: "folderView",
        extensionPointIds: [
          APP_FILES_FOLDER_VIEWS_FOLDER,
          APP_FILES_FOLDER_VIEWS_FAVORITES,
          APP_FILES_FOLDER_VIEWS_PROJECT_SPACES,
          APP_FILES_FOLDER_VIEWS_TRASH,
          APP_FILES_FOLDER_VIEWS_TRASH_OVERVIEW,
          APP_FILES_FOLDER_VIEWS_SHARED_VIA_LINK,
          APP_FILES_FOLDER_VIEWS_SHARED_WITH_OTHERS,
          APP_FILES_FOLDER_VIEWS_SHARED_WITH_ME,
          APP_FILES_FOLDER_VIEWS_SEARCH,
        ],
        userPreference: {
          optionLabel: "Condensed table view",
        },
        folderView: {
          name: "resource-table-condensed",
          label: "Condensed table view",
          icon: "align-justify",
          component: ResourceTable,
        },
      },
      {
        id: FILES_FOLDER_VIEW_RESOURCE_TABLE,
        type: "folderView",
        extensionPointIds: [
          APP_FILES_FOLDER_VIEWS_FOLDER,
          APP_FILES_FOLDER_VIEWS_FAVORITES,
          APP_FILES_FOLDER_VIEWS_PROJECT_SPACES,
          APP_FILES_FOLDER_VIEWS_TRASH,
          APP_FILES_FOLDER_VIEWS_TRASH_OVERVIEW,
          APP_FILES_FOLDER_VIEWS_SHARED_VIA_LINK,
          APP_FILES_FOLDER_VIEWS_SHARED_WITH_OTHERS,
          APP_FILES_FOLDER_VIEWS_SHARED_WITH_ME,
          APP_FILES_FOLDER_VIEWS_SEARCH,
        ],
        userPreference: {
          optionLabel: "Default table view",
        },
        folderView: {
          name: "resource-table",
          label: "Default table view",
          icon: "table",
          component: ResourceTable,
        },
      },
      {
        id: FILES_FOLDER_VIEW_RESOURCE_TILES,
        type: "folderView",
        extensionPointIds: [
          APP_FILES_FOLDER_VIEWS_FOLDER,
          APP_FILES_FOLDER_VIEWS_FAVORITES,
          APP_FILES_FOLDER_VIEWS_PROJECT_SPACES,
          APP_FILES_FOLDER_VIEWS_TRASH,
          APP_FILES_FOLDER_VIEWS_TRASH_OVERVIEW,
          APP_FILES_FOLDER_VIEWS_SHARED_VIA_LINK,
          APP_FILES_FOLDER_VIEWS_SHARED_WITH_OTHERS,
          APP_FILES_FOLDER_VIEWS_SHARED_WITH_ME,
          APP_FILES_FOLDER_VIEWS_SEARCH,
        ],
        userPreference: {
          optionLabel: "Tiles view",
        },
        folderView: {
          name: "resource-tiles",
          label: "Tiles view",
          icon: "grid-2x2",
          component: ResourceTiles,
        },
      },
      {
        id: FILES_CONTEXT_ACTION_DOWNLOAD_FILE,
        type: "action",
        extensionPointIds: [
          GLOBAL_FILES_CONTEXT_ACTIONS,
          GLOBAL_FILES_BATCH_ACTIONS,
          APP_FILES_SIDEBAR_ACTIONS,
        ],
        action: downloadFileAction,
      },
      {
        id: FILES_CONTEXT_ACTION_DOWNLOAD_ARCHIVE,
        type: "action",
        extensionPointIds: [
          GLOBAL_FILES_CONTEXT_ACTIONS,
          GLOBAL_FILES_BATCH_ACTIONS,
          APP_FILES_SIDEBAR_ACTIONS,
        ],
        action: downloadArchiveAction,
      },
      {
        id: FILES_CONTEXT_ACTION_DELETE_FILE,
        type: "action",
        extensionPointIds: [
          GLOBAL_FILES_CONTEXT_ACTIONS,
          GLOBAL_FILES_BATCH_ACTIONS,
          APP_FILES_SIDEBAR_ACTIONS,
          APP_PREVIEW_TOOLBAR_ACTIONS,
        ],
        action: deleteFileAction,
      },
      {
        id: FILES_CONTEXT_ACTION_DELETE_FILE_PERMANENT,
        type: "action",
        extensionPointIds: [
          GLOBAL_FILES_CONTEXT_ACTIONS,
          GLOBAL_FILES_BATCH_ACTIONS,
          APP_FILES_SIDEBAR_ACTIONS,
        ],
        action: trashDeletePermanentlyAction,
      },
      {
        id: FILES_CONTEXT_ACTION_RESTORE_FILE,
        type: "action",
        extensionPointIds: [
          GLOBAL_FILES_CONTEXT_ACTIONS,
          GLOBAL_FILES_BATCH_ACTIONS,
          APP_FILES_SIDEBAR_ACTIONS,
        ],
        action: restoreAction,
      },
      {
        id: FILES_CONTEXT_ACTION_COPY,
        type: "action",
        extensionPointIds: [
          GLOBAL_FILES_CONTEXT_ACTIONS,
          GLOBAL_FILES_BATCH_ACTIONS,
          APP_FILES_SIDEBAR_ACTIONS,
        ],
        action: copyAction,
      },
      {
        id: FILES_CONTEXT_ACTION_MOVE,
        type: "action",
        extensionPointIds: [
          GLOBAL_FILES_CONTEXT_ACTIONS,
          GLOBAL_FILES_BATCH_ACTIONS,
          APP_FILES_SIDEBAR_ACTIONS,
        ],
        action: moveAction,
      },
      {
        id: FILES_CONTEXT_ACTION_OPEN_SHORTCUT,
        type: "action",
        extensionPointIds: [GLOBAL_FILES_CONTEXT_ACTIONS],
        action: openShortcutAction,
      },
      {
        id: FILES_QUICK_ACTION_COLLABORATOR,
        type: "action",
        extensionPointIds: [
          APP_FILES_QUICK_ACTIONS,
          GLOBAL_FILES_CONTEXT_ACTIONS,
        ],
        action: showSharesAction,
      },
      {
        id: FILES_QUICK_ACTION_QUICKLINK,
        type: "action",
        extensionPointIds: [
          APP_FILES_QUICK_ACTIONS,
          GLOBAL_FILES_CONTEXT_ACTIONS,
        ],
        action: copyPermanentLinkAction,
      },
      {
        id: FILES_CONTEXT_ACTION_RENAME,
        type: "action",
        extensionPointIds: [
          GLOBAL_FILES_CONTEXT_ACTIONS,
          GLOBAL_FILES_RESOURCE_TABLE_ACTIONS,
          APP_FILES_SIDEBAR_ACTIONS,
        ],
        action: renameAction,
      },
      {
        id: FILES_CONTEXT_ACTION_CREATE_SPACE_FROM_RESOURCE,
        type: "action",
        extensionPointIds: [
          GLOBAL_FILES_CONTEXT_ACTIONS,
          APP_FILES_SIDEBAR_ACTIONS,
        ],
        action: createSpaceFromResourceAction,
      },
      {
        id: FILES_CONTEXT_ACTION_ENABLE_SYNC,
        type: "action",
        extensionPointIds: [
          GLOBAL_FILES_CONTEXT_ACTIONS,
          GLOBAL_FILES_BATCH_ACTIONS,
          APP_FILES_SIDEBAR_ACTIONS,
        ],
        action: enableSyncAction,
      },
      {
        id: FILES_CONTEXT_ACTION_DISABLE_SYNC,
        type: "action",
        extensionPointIds: [
          GLOBAL_FILES_CONTEXT_ACTIONS,
          GLOBAL_FILES_BATCH_ACTIONS,
          APP_FILES_SIDEBAR_ACTIONS,
        ],
        action: disableSyncAction,
      },
      {
        id: FILES_CONTEXT_ACTION_FAVORITE,
        type: "action",
        extensionPointIds: [
          APP_PREVIEW_TOOLBAR_ACTIONS,
          GLOBAL_FILES_CONTEXT_ACTIONS,
          GLOBAL_FILES_BATCH_ACTIONS,
          APP_FILES_SIDEBAR_ACTIONS,
        ],
        action: favoriteAction,
      },
      {
        id: FILES_SIDEBAR_ACTION_DETAILS,
        type: "action",
        extensionPointIds: [
          APP_ADMIN_SETTINGS_SPACES_CONTEXT_ACTIONS,
          GLOBAL_FILES_CONTEXT_ACTIONS,
        ],
        action: showDetailsAction,
      },
      {
        id: FILES_CONTEXT_ACTION_TOGGLE_HIDE_SHARE,
        type: "action",
        extensionPointIds: [
          GLOBAL_FILES_CONTEXT_ACTIONS,
          GLOBAL_FILES_BATCH_ACTIONS,
          APP_FILES_SIDEBAR_ACTIONS,
        ],
        action: toggleHideShareAction,
      },
      {
        id: FILES_CONTEXT_ACTION_LOCK_VAULT,
        type: "action",
        extensionPointIds: [
          GLOBAL_FILES_CONTEXT_ACTIONS,
          APP_FILES_SIDEBAR_ACTIONS,
        ],
        action: vaultLockAction,
      },
      {
        id: FILES_CONTEXT_ACTION_UNLOCK_VAULT,
        type: "action",
        extensionPointIds: [
          GLOBAL_FILES_CONTEXT_ACTIONS,
          APP_FILES_SIDEBAR_ACTIONS,
        ],
        action: vaultUnlockAction,
      },
      {
        id: FILES_CONTEXT_ACTION_DOWNLOAD_FILE_FALLBACK,
        type: "action",
        extensionPointIds: [GLOBAL_FILES_DEFAULT_ACTION_FALLBACK],
        action: fallbackToDownloadAction,
      },
      {
        id: FILES_CONTEXT_ACTION_NAVIGATE,
        type: "action",
        extensionPointIds: [GLOBAL_FILES_CONTEXT_ACTIONS],
        action: navigateAction,
      },
      {
        id: `${FILES_TRASH_ACTION_PREFIX}trash-restore`,
        type: "action",
        extensionPointIds: [APP_FILES_TRASH_QUICK_ACTIONS],
        action: trashRestoreAction,
      },
      {
        id: `${FILES_TRASH_ACTION_PREFIX}trash-delete-permanently`,
        type: "action",
        extensionPointIds: [APP_FILES_TRASH_QUICK_ACTIONS],
        action: trashDeletePermanentlyAction,
      },
      {
        id: `${FILES_TRASH_ACTION_PREFIX}trash-empty`,
        type: "action",
        extensionPointIds: [APP_FILES_TRASH_QUICK_ACTIONS],
        action: trashEmptyAction,
      },
      {
        id: `${FILES_SIDEBAR_PANEL_PREFIX}no-selection`,
        type: "sidebarPanel",
        extensionPointIds: [GLOBAL_FILES_SIDEBAR],
        panel: {
          name: "no-selection",
          label: () => "Details",
          component: NoSelection,
        },
      },
      {
        id: `${FILES_SIDEBAR_PANEL_PREFIX}no-selection-trash`,
        type: "sidebarPanel",
        extensionPointIds: [GLOBAL_FILES_SIDEBAR],
        panel: {
          name: "no-selection-trash",
          label: () => "Details",
          component: TrashNoSelection,
        },
      },
      {
        id: `${FILES_SIDEBAR_PANEL_PREFIX}details`,
        type: "sidebarPanel",
        extensionPointIds: [GLOBAL_FILES_SIDEBAR],
        panel: {
          name: "details",
          label: () => "Details",
          component: FileDetails,
        },
      },
      {
        id: `${FILES_SIDEBAR_PANEL_PREFIX}details-multiple`,
        type: "sidebarPanel",
        extensionPointIds: [GLOBAL_FILES_SIDEBAR],
        panel: {
          name: "details-multiple",
          label: () => "Details",
          component: FileDetailsMultiple,
        },
      },
      {
        id: `${FILES_SIDEBAR_PANEL_PREFIX}actions`,
        type: "sidebarPanel",
        extensionPointIds: [GLOBAL_FILES_SIDEBAR],
        panel: {
          name: "actions",
          label: () => "Actions",
          component: FileActions,
        },
      },
      {
        id: `${FILES_SIDEBAR_PANEL_PREFIX}sharing`,
        type: "sidebarPanel",
        extensionPointIds: [GLOBAL_FILES_SIDEBAR],
        panel: {
          name: "sharing",
          label: () => "Shares",
          component: SharesPanel,
        },
      },
      {
        id: `${FILES_SIDEBAR_PANEL_PREFIX}versions`,
        type: "sidebarPanel",
        extensionPointIds: [GLOBAL_FILES_SIDEBAR],
        panel: {
          name: "versions",
          label: () => "Versions",
          component: FileVersions,
        },
      },
      {
        id: `${FILES_SIDEBAR_PANEL_PREFIX}activities`,
        type: "sidebarPanel",
        extensionPointIds: [GLOBAL_FILES_SIDEBAR],
        panel: {
          name: "activities",
          label: () => "Activities",
          component: ActivitiesPanel,
        },
      },
      {
        id: `${FILES_SIDEBAR_PANEL_PREFIX}exif`,
        type: "sidebarPanel",
        extensionPointIds: [GLOBAL_FILES_SIDEBAR],
        panel: {
          name: "exif",
          label: () => "Image Info",
          component: ExifPanel,
        },
      },
      {
        id: `${FILES_SIDEBAR_PANEL_PREFIX}audio-meta`,
        type: "sidebarPanel",
        extensionPointIds: [GLOBAL_FILES_SIDEBAR],
        panel: {
          name: "audio-meta",
          label: () => "Audio Info",
          component: AudioMetaPanel,
        },
      },
      {
        id: FILES_VAULT_INDICATOR_LOCKED,
        type: "resourceIndicator",
        extensionPointIds: [GLOBAL_FILES_RESOURCE_INDICATOR],
        indicator: {
          id: "vault-locked",
          label: () => "This vault is locked",
          icon: "lock",
          isVisible: {
            and: [
              {
                context: "isVaultRoot",
                isTrue: true,
              },
              {
                context: "app.vault.unlocked",
                isFalse: true,
              },
            ],
          },
        },
      },
      {
        id: FILES_VAULT_INDICATOR_UNLOCKED,
        type: "resourceIndicator",
        extensionPointIds: [GLOBAL_FILES_RESOURCE_INDICATOR],
        indicator: {
          id: "vault-unlocked",
          label: () => "This vault is unlocked in your session",
          icon: "lock-open",
          isVisible: {
            and: [
              {
                context: "isVaultRoot",
                isTrue: true,
              },
              {
                context: "app.vault.unlocked",
                isTrue: true,
              },
            ],
          },
        },
      },
      {
        id: FILES_FLOATING_ACTION_BUTTON,
        type: "customComponent",
        extensionPointIds: [APP_RUNTIME_PRIMARY_ACTION],
        isVisible: inFilesApp,
        render: FilesNewButton,
      },
      {
        id: `${FILES_FLOATING_ACTION_BUTTON}.floating`,
        type: "customComponent",
        extensionPointIds: [APP_RUNTIME_FLOATING_ACTION],
        isVisible: inFilesApp,
        render: FilesFab,
      },
  ];
  const dispose = registerExtension(...extensions);
  return () => {
    dispose();
    disposeUpload();
  };
}
