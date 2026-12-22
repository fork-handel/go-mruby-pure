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
  APP_FILES_SHARED_WITH_ME_BATCH_ACTIONS,
  APP_FILES_TRASH_BATCH_ACTIONS,
  APP_FILES_TRASH_QUICK_ACTIONS,
  APP_FILES_TRASH_TOOLBAR_ACTIONS,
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
import FilesFab from "@/screens/logged_in/files/FilesFab";
import FilesNewButton from "@/screens/logged_in/files/FilesNewButton";
import ResourceTable from "@/screens/logged_in/files/ResourceTable";
import ResourceTiles from "@/screens/logged_in/files/ResourceTiles";
import ActivitiesPanel from "@/screens/logged_in/files/sidebar/ActivitiesPanel";
import AudioMetaPanel from "@/screens/logged_in/files/sidebar/AudioMetaPanel";
import ExifPanel from "@/screens/logged_in/files/sidebar/ExifPanel";
import FileActions from "@/screens/logged_in/files/sidebar/FileActions";
import FileDetails from "@/screens/logged_in/files/sidebar/FileDetails";
import FileDetailsMultiple from "@/screens/logged_in/files/sidebar/FileDetailsMultiple";
import FileVersions from "@/screens/logged_in/files/sidebar/FileVersions";
import NoSelection from "@/screens/logged_in/files/sidebar/NoSelection";
import SharesPanel from "@/screens/logged_in/files/sidebar/SharesPanel";
import TrashNoSelection from "@/screens/logged_in/files/sidebar/TrashNoSelection";
import {
  FILES_CONTEXT_ACTION_COPY,
  FILES_CONTEXT_ACTION_DUPLICATE,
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
} from "@plaatfm/core/constants";
import { inFilesApp } from "@/screens/logged_in/files/inFilesApp";

import { registerExtension, type Extension } from "@plaatfm/extension-system/extension-types";
import { registerUploadMenu } from "@plaatfm/extension-system/uploadMenu";
import { internalClaims } from "@/extensions/claims";

/**
 * Registered by this file:
 *
 * app.files.nav.personal                                                       sidebarNav         app.navItems
 * app.files.nav.favorites                                                      sidebarNav         app.navItems
 * app.files.nav.shares                                                         sidebarNav         app.navItems
 * app.files.nav.spaces                                                         sidebarNav         app.navItems
 * app.files.nav.trash                                                          sidebarNav         app.navItems
 * com.github.opencloud-eu.web.files.folder-view.resource-table-condensed       folderView         app.files.folder-views.folder
 * com.github.opencloud-eu.web.files.folder-view.resource-table-condensed       folderView         app.files.folder-views.favorites
 * com.github.opencloud-eu.web.files.folder-view.resource-table-condensed       folderView         app.files.folder-views.project-spaces
 * com.github.opencloud-eu.web.files.folder-view.resource-table-condensed       folderView         app.files.folder-views.trash
 * com.github.opencloud-eu.web.files.folder-view.resource-table-condensed       folderView         app.files.folder-views.trash-overview
 * com.github.opencloud-eu.web.files.folder-view.resource-table-condensed       folderView         app.files.folder-views.shared-via-link
 * com.github.opencloud-eu.web.files.folder-view.resource-table-condensed       folderView         app.files.folder-views.shared-with-others
 * com.github.opencloud-eu.web.files.folder-view.resource-table-condensed       folderView         app.files.folder-views.shared-with-me
 * com.github.opencloud-eu.web.files.folder-view.resource-table-condensed       folderView         app.files.folder-views.search
 * com.github.opencloud-eu.web.files.folder-view.resource-table                 folderView         app.files.folder-views.folder
 * com.github.opencloud-eu.web.files.folder-view.resource-table                 folderView         app.files.folder-views.favorites
 * com.github.opencloud-eu.web.files.folder-view.resource-table                 folderView         app.files.folder-views.project-spaces
 * com.github.opencloud-eu.web.files.folder-view.resource-table                 folderView         app.files.folder-views.trash
 * com.github.opencloud-eu.web.files.folder-view.resource-table                 folderView         app.files.folder-views.trash-overview
 * com.github.opencloud-eu.web.files.folder-view.resource-table                 folderView         app.files.folder-views.shared-via-link
 * com.github.opencloud-eu.web.files.folder-view.resource-table                 folderView         app.files.folder-views.shared-with-others
 * com.github.opencloud-eu.web.files.folder-view.resource-table                 folderView         app.files.folder-views.shared-with-me
 * com.github.opencloud-eu.web.files.folder-view.resource-table                 folderView         app.files.folder-views.search
 * com.github.opencloud-eu.web.files.folder-view.resource-tiles                 folderView         app.files.folder-views.folder
 * com.github.opencloud-eu.web.files.folder-view.resource-tiles                 folderView         app.files.folder-views.favorites
 * com.github.opencloud-eu.web.files.folder-view.resource-tiles                 folderView         app.files.folder-views.project-spaces
 * com.github.opencloud-eu.web.files.folder-view.resource-tiles                 folderView         app.files.folder-views.trash
 * com.github.opencloud-eu.web.files.folder-view.resource-tiles                 folderView         app.files.folder-views.trash-overview
 * com.github.opencloud-eu.web.files.folder-view.resource-tiles                 folderView         app.files.folder-views.shared-via-link
 * com.github.opencloud-eu.web.files.folder-view.resource-tiles                 folderView         app.files.folder-views.shared-with-others
 * com.github.opencloud-eu.web.files.folder-view.resource-tiles                 folderView         app.files.folder-views.shared-with-me
 * com.github.opencloud-eu.web.files.folder-view.resource-tiles                 folderView         app.files.folder-views.search
 * com.github.opencloud-eu.web.files.context-action.download-file               menuItem           global.files.context-actions
 * com.github.opencloud-eu.web.files.context-action.download-file               menuItem           global.files.batch-actions
 * com.github.opencloud-eu.web.files.context-action.download-file               menuItem           app.files.sidebar.actions
 * com.github.opencloud-eu.web.files.context-action.download-archive            menuItem           global.files.context-actions
 * com.github.opencloud-eu.web.files.context-action.download-archive            menuItem           global.files.batch-actions
 * com.github.opencloud-eu.web.files.context-action.download-archive            menuItem           app.files.sidebar.actions
 * com.github.opencloud-eu.web.files.context-action.delete-file                 menuItem           global.files.context-actions
 * com.github.opencloud-eu.web.files.context-action.delete-file                 menuItem           global.files.batch-actions
 * com.github.opencloud-eu.web.files.context-action.delete-file                 menuItem           app.files.sidebar.actions
 * com.github.opencloud-eu.web.files.context-action.delete-file                 menuItem           app.preview.toolbar-actions
 * com.github.opencloud-eu.web.files.context-action.delete-file-permanent       menuItem           global.files.context-actions
 * com.github.opencloud-eu.web.files.context-action.delete-file-permanent       menuItem           global.files.batch-actions
 * com.github.opencloud-eu.web.files.context-action.delete-file-permanent       menuItem           app.files.sidebar.actions
 * com.github.opencloud-eu.web.files.context-action.restore-file                menuItem           global.files.context-actions
 * com.github.opencloud-eu.web.files.context-action.restore-file                menuItem           global.files.batch-actions
 * com.github.opencloud-eu.web.files.context-action.restore-file                menuItem           app.files.sidebar.actions
 * com.github.opencloud-eu.web.files.context-action.copy                        menuItem           global.files.context-actions
 * com.github.opencloud-eu.web.files.context-action.copy                        menuItem           global.files.batch-actions
 * com.github.opencloud-eu.web.files.context-action.copy                        menuItem           app.files.sidebar.actions
 * com.github.opencloud-eu.web.files.context-action.duplicate                   menuItem           global.files.context-actions
 * com.github.opencloud-eu.web.files.context-action.duplicate                   menuItem           global.files.batch-actions
 * com.github.opencloud-eu.web.files.context-action.duplicate                   menuItem           app.files.sidebar.actions
 * com.github.opencloud-eu.web.files.context-action.move                        menuItem           global.files.context-actions
 * com.github.opencloud-eu.web.files.context-action.move                        menuItem           global.files.batch-actions
 * com.github.opencloud-eu.web.files.context-action.move                        menuItem           app.files.sidebar.actions
 * com.github.opencloud-eu.web.files.context-action.open-shortcut               menuItem           global.files.context-actions
 * com.github.opencloud-eu.web.files.quick-action.collaborator                  menuItem           app.files.quick-actions
 * com.github.opencloud-eu.web.files.quick-action.collaborator                  menuItem           global.files.context-actions
 * com.github.opencloud-eu.web.files.quick-action.quicklink                     menuItem           app.files.quick-actions
 * com.github.opencloud-eu.web.files.quick-action.quicklink                     menuItem           global.files.context-actions
 * com.github.opencloud-eu.web.files.context-action.rename                      menuItem           global.files.context-actions
 * com.github.opencloud-eu.web.files.context-action.rename                      menuItem           global.files.resource-table-actions
 * com.github.opencloud-eu.web.files.context-action.rename                      menuItem           app.files.sidebar.actions
 * com.github.opencloud-eu.web.files.context-action.create-space-from-resource  menuItem           global.files.context-actions
 * com.github.opencloud-eu.web.files.context-action.create-space-from-resource  menuItem           app.files.sidebar.actions
 * com.github.opencloud-eu.web.files.context-action.enable-sync                 menuItem           global.files.context-actions
 * com.github.opencloud-eu.web.files.context-action.enable-sync                 menuItem           global.files.batch-actions
 * com.github.opencloud-eu.web.files.context-action.enable-sync                 menuItem           app.files.sidebar.actions
 * com.github.opencloud-eu.web.files.context-action.enable-sync                 menuItem           app.files.shared-with-me.batch-actions
 * com.github.opencloud-eu.web.files.context-action.disable-sync                menuItem           global.files.context-actions
 * com.github.opencloud-eu.web.files.context-action.disable-sync                menuItem           global.files.batch-actions
 * com.github.opencloud-eu.web.files.context-action.disable-sync                menuItem           app.files.sidebar.actions
 * com.github.opencloud-eu.web.files.context-action.disable-sync                menuItem           app.files.shared-with-me.batch-actions
 * com.github.opencloud-eu.web.files.context-action.favorite                    menuItem           app.preview.toolbar-actions
 * com.github.opencloud-eu.web.files.context-action.favorite                    menuItem           global.files.context-actions
 * com.github.opencloud-eu.web.files.context-action.favorite                    menuItem           global.files.batch-actions
 * com.github.opencloud-eu.web.files.context-action.favorite                    menuItem           app.files.sidebar.actions
 * com.github.opencloud-eu.web.files.sidebar-action.details                     menuItem           app.admin-settings.spaces.context-actions
 * com.github.opencloud-eu.web.files.sidebar-action.details                     menuItem           global.files.context-actions
 * com.github.opencloud-eu.web.files.context-action.toggle-hide-share           menuItem           global.files.context-actions
 * com.github.opencloud-eu.web.files.context-action.toggle-hide-share           menuItem           global.files.batch-actions
 * com.github.opencloud-eu.web.files.context-action.toggle-hide-share           menuItem           app.files.sidebar.actions
 * com.github.opencloud-eu.web.files.context-action.toggle-hide-share           menuItem           app.files.shared-with-me.batch-actions
 * com.github.opencloud-eu.web.files.context-action.lock-vault                  menuItem           global.files.context-actions
 * com.github.opencloud-eu.web.files.context-action.lock-vault                  menuItem           app.files.sidebar.actions
 * com.github.opencloud-eu.web.files.context-action.unlock-vault                menuItem           global.files.context-actions
 * com.github.opencloud-eu.web.files.context-action.unlock-vault                menuItem           app.files.sidebar.actions
 * com.github.opencloud-eu.web.files.context-action.download-file-fallback      menuItem           global.files.default-action-fallback
 * com.github.opencloud-eu.web.files.context-action.navigate                    menuItem           global.files.context-actions
 * com.github.opencloud-eu.web.files.trash-action.trash-restore                 menuItem           app.files.trash-quick-actions
 * com.github.opencloud-eu.web.files.trash-action.trash-restore                 menuItem           app.files.trash-batch-actions
 * com.github.opencloud-eu.web.files.trash-action.trash-delete-permanently      menuItem           app.files.trash-quick-actions
 * com.github.opencloud-eu.web.files.trash-action.trash-delete-permanently      menuItem           app.files.trash-batch-actions
 * com.github.opencloud-eu.web.files.trash-action.trash-empty                   menuItem           app.files.trash-toolbar-actions
 * com.github.opencloud-eu.web.files.sidebar-panel.no-selection                 sidebarPanel       global.files.sidebar
 * com.github.opencloud-eu.web.files.sidebar-panel.no-selection-trash           sidebarPanel       global.files.sidebar
 * com.github.opencloud-eu.web.files.sidebar-panel.details                      sidebarPanel       global.files.sidebar
 * com.github.opencloud-eu.web.files.sidebar-panel.details-multiple             sidebarPanel       global.files.sidebar
 * com.github.opencloud-eu.web.files.sidebar-panel.actions                      sidebarPanel       global.files.sidebar
 * com.github.opencloud-eu.web.files.sidebar-panel.sharing                      sidebarPanel       global.files.sidebar
 * com.github.opencloud-eu.web.files.sidebar-panel.versions                     sidebarPanel       global.files.sidebar
 * com.github.opencloud-eu.web.files.sidebar-panel.activities                   sidebarPanel       global.files.sidebar
 * com.github.opencloud-eu.web.files.sidebar-panel.exif                         sidebarPanel       global.files.sidebar
 * com.github.opencloud-eu.web.files.sidebar-panel.audio-meta                   sidebarPanel       global.files.sidebar
 * com.github.opencloud-eu.web.files.vault-indicator.locked                     resourceIndicator  global.files.resource-indicator
 * com.github.opencloud-eu.web.files.vault-indicator.unlocked                   resourceIndicator  global.files.resource-indicator
 * com.github.opencloud-eu.web.files.floating-action-button                     customComponent    app.runtime.primary-action
 * com.github.opencloud-eu.web.files.floating-action-button.floating            customComponent    app.runtime.floating-action
 */

/**
 * The files host's own registrations: nav, folder views, sidebar panels,
 * catalogue actions, indicators and primary/floating actions. The files
 * browser is host code (src/app/(logged_in)/(home)/files/), not an
 * extension — this builtin is the host announcing its defaults.
 */
export function registerFilesExtensions() {
  const disposeUpload = registerUploadMenu(internalClaims());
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
      type: "menuItem",
      extensionPointIds: [
        GLOBAL_FILES_CONTEXT_ACTIONS,
        GLOBAL_FILES_BATCH_ACTIONS,
        APP_FILES_SIDEBAR_ACTIONS,
      ],
      action: "file.download",
      args: [
        "{driveId}",
        "{resources.0.value}",
      ],
      label: "Download",
      icon: "download",
      priority: 10,
      category: "tertiary",
      isEnabled: {
        and: [
          {
            context: "resources.length",
            equals: 1,
          },
          {
            context: "resources.0.type",
            equals: "file",
          },
        ],
      },
    },
    {
      id: FILES_CONTEXT_ACTION_DOWNLOAD_ARCHIVE,
      type: "menuItem",
      extensionPointIds: [
        GLOBAL_FILES_CONTEXT_ACTIONS,
        GLOBAL_FILES_BATCH_ACTIONS,
        APP_FILES_SIDEBAR_ACTIONS,
      ],
      action: "file.download-archive",
      args: [
        "{capabilities.archiverUrl}",
        "{ids}",
        "{archiveName}",
      ],
      label: "Download",
      icon: "archive",
      priority: 12,
      category: "tertiary",
      isEnabled: {
        and: [
          {
            context: "capabilities.hasArchiver",
            isTrue: true,
          },
          {
            context: "resources.length",
            greaterThan: 0,
          },
          {
            or: [
              {
                context: "resources.length",
                greaterThan: 1,
              },
              {
                context: "resources.0.type",
                equals: "folder",
              },
            ],
          },
        ],
      },
    },
    {
      id: FILES_CONTEXT_ACTION_DELETE_FILE,
      type: "menuItem",
      extensionPointIds: [
        GLOBAL_FILES_CONTEXT_ACTIONS,
        GLOBAL_FILES_BATCH_ACTIONS,
        APP_FILES_SIDEBAR_ACTIONS,
        APP_PREVIEW_TOOLBAR_ACTIONS,
      ],
      action: "file.navigate",
      args: [
        "/files/delete",
        {
          driveId: "{driveId}",
          paths: "{paths}",
          ids: "{ids}",
          names: "{names}",
        },
      ],
      label: "Delete",
      icon: "trash",
      priority: 50,
      category: "tertiary",
      destructive: true,
      isEnabled: {
        and: [
          {
            context: "resources.length",
            greaterThan: 0,
          },
          {
            context: "resources",
            every: [{context: "permissions", includes: "D"}],
          },
          {
            context: "resources",
            every: [{context: "isIncomingShare", isFalse: true}],
          },
          {
            context: "resources",
            every: [{context: "isTrash", isFalse: true}],
          },
          {
            context: "resources",
            every: [{context: "isShareRoot", isFalse: true}],
          },
        ],
      },
    },
    {
      id: FILES_CONTEXT_ACTION_DELETE_FILE_PERMANENT,
      type: "menuItem",
      extensionPointIds: [
        GLOBAL_FILES_CONTEXT_ACTIONS,
        GLOBAL_FILES_BATCH_ACTIONS,
        APP_FILES_SIDEBAR_ACTIONS,
      ],
      action: "file.navigate",
      args: [
        "/files/delete-permanently",
        {
          driveId: "{driveId}",
          ids: "{ids}",
          names: "{names}",
        },
      ],
      label: "Permanently delete",
      icon: "trash-2",
      priority: 20,
      category: "tertiary",
      destructive: true,
      isEnabled: {
        context: "resources.length",
        greaterThan: 0,
      },
    },
    {
      id: FILES_CONTEXT_ACTION_RESTORE_FILE,
      type: "menuItem",
      extensionPointIds: [
        GLOBAL_FILES_CONTEXT_ACTIONS,
        GLOBAL_FILES_BATCH_ACTIONS,
        APP_FILES_SIDEBAR_ACTIONS,
      ],
      action: "file.restore",
      args: [
        "{driveId}",
        "{resources.0.id}",
        "{resources.0.path}",
      ],
      label: "Restore",
      icon: "undo-2",
      priority: 15,
      category: "tertiary",
      isEnabled: {
        and: [
          {
            context: "resources.length",
            greaterThan: 0,
          },
          {
            context: "resources",
            every: [{context: "isTrash", isTrue: true}],
          },
        ],
      },
    },
    {
      id: FILES_CONTEXT_ACTION_COPY,
      type: "menuItem",
      extensionPointIds: [
        GLOBAL_FILES_CONTEXT_ACTIONS,
        GLOBAL_FILES_BATCH_ACTIONS,
        APP_FILES_SIDEBAR_ACTIONS,
      ],
      action: "file.navigate",
      args: [
        "/files/copy",
        {
          driveId: "{driveId}",
          path: "{path}",
          paths: "{paths}",
          names: "{names}",
        },
      ],
      label: "Copy to…",
      icon: "copy",
      priority: 30,
      category: "tertiary",
      isEnabled: {
        and: [
          {
            context: "resources.length",
            greaterThan: 0,
          },
          {
            context: "resources",
            every: [{context: "isSpace", isFalse: true}],
          },
          {
            context: "resources",
            every: [{context: "isTrash", isFalse: true}],
          },
        ],
      },
    },
    {
      id: FILES_CONTEXT_ACTION_DUPLICATE,
      type: "menuItem",
      extensionPointIds: [
        GLOBAL_FILES_CONTEXT_ACTIONS,
        GLOBAL_FILES_BATCH_ACTIONS,
        APP_FILES_SIDEBAR_ACTIONS,
      ],
      action: "file.duplicate",
      args: [
        "{driveId}",
        "{resources.0.path}",
      ],
      label: "Duplicate",
      icon: "copy-plus",
      priority: 35,
      category: "tertiary",
      isEnabled: {
        and: [
          {
            context: "resources.length",
            equals: 1,
          },
          {
            context: "folder.canCreate",
            isTrue: true,
          },
          {
            context: "resources",
            every: [{context: "isSpace", isFalse: true}],
          },
          {
            context: "resources",
            every: [{context: "isTrash", isFalse: true}],
          },
        ],
      },
    },
    {
      id: FILES_CONTEXT_ACTION_MOVE,
      type: "menuItem",
      extensionPointIds: [
        GLOBAL_FILES_CONTEXT_ACTIONS,
        GLOBAL_FILES_BATCH_ACTIONS,
        APP_FILES_SIDEBAR_ACTIONS,
      ],
      action: "file.navigate",
      args: [
        "/files/move",
        {
          driveId: "{driveId}",
          path: "{path}",
          paths: "{paths}",
          names: "{names}",
        },
      ],
      label: "Move to…",
      icon: "move",
      priority: 40,
      category: "tertiary",
      isEnabled: {
        and: [
          {
            context: "resources.length",
            greaterThan: 0,
          },
          {
            context: "resources",
            every: [{context: "permissions", includes: "V"}],
          },
          {
            context: "resources",
            every: [{context: "isSpace", isFalse: true}],
          },
          {
            context: "resources",
            every: [{context: "isTrash", isFalse: true}],
          },
          {
            context: "resources",
            every: [{context: "isLocked", isFalse: true}],
          },
        ],
      },
    },
    {
      id: FILES_CONTEXT_ACTION_OPEN_SHORTCUT,
      type: "menuItem",
      extensionPointIds: [GLOBAL_FILES_CONTEXT_ACTIONS],
      action: "file.open-shortcut",
      args: [
        "{driveId}",
        "{resources.0.path}",
      ],
      label: "Open shortcut",
      icon: "external-link",
      priority: 1,
      category: "primary",
      isEnabled: {
        and: [
          {
            context: "resources.length",
            equals: 1,
          },
          {
            context: "resources.0.isUrlShortcut",
            isTrue: true,
          },
        ],
      },
    },
    {
      id: FILES_QUICK_ACTION_COLLABORATOR,
      type: "menuItem",
      extensionPointIds: [
        APP_FILES_QUICK_ACTIONS,
        GLOBAL_FILES_CONTEXT_ACTIONS,
      ],
      action: "file.show-shares",
      args: ["{selected}"],
      label: "Share",
      icon: "user-plus",
      priority: 70,
      category: "secondary",
      isEnabled: {
        and: [
          {
            context: "resources.length",
            equals: 1,
          },
          {
            context: "capabilities.canShare",
            isTrue: true,
          },
        ],
      },
    },
    {
      id: FILES_QUICK_ACTION_QUICKLINK,
      type: "menuItem",
      extensionPointIds: [
        APP_FILES_QUICK_ACTIONS,
        GLOBAL_FILES_CONTEXT_ACTIONS,
      ],
      action: "file.copy-permanent-link",
      args: ["{resources.0.privateLink}"],
      label: "Copy permanent link",
      icon: "link",
      priority: 80,
      category: "secondary",
      isEnabled: {
        and: [
          {
            context: "resources.length",
            equals: 1,
          },
          {
            context: "resources.0.hasPrivateLink",
            isTrue: true,
          },
        ],
      },
    },
    {
      id: FILES_CONTEXT_ACTION_RENAME,
      type: "menuItem",
      extensionPointIds: [
        GLOBAL_FILES_CONTEXT_ACTIONS,
        GLOBAL_FILES_RESOURCE_TABLE_ACTIONS,
        APP_FILES_SIDEBAR_ACTIONS,
      ],
      action: "file.navigate",
      args: [
        "/files/rename",
        {
          driveId: "{driveId}",
          path: "{resources.0.path}",
          name: "{resources.0.name}",
        },
      ],
      label: "Rename",
      icon: "edit",
      priority: 20,
      category: "tertiary",
      isEnabled: {
        and: [
          {
            context: "resources.length",
            equals: 1,
          },
          {
            context: "resources",
            every: [{context: "permissions", includes: "N"}],
          },
          {
            context: "resources",
            every: [{context: "isTrash", isFalse: true}],
          },
          {
            context: "resources",
            every: [{context: "isProjectSpace", isFalse: true}],
          },
          {
            or: [
              {
                context: "resources.0.isIncomingShare",
                isFalse: true,
              },
              {
                context: "capabilities.canRenameShares",
                isTrue: true,
              },
            ],
          },
        ],
      },
    },
    {
      id: FILES_CONTEXT_ACTION_CREATE_SPACE_FROM_RESOURCE,
      type: "menuItem",
      extensionPointIds: [
        GLOBAL_FILES_CONTEXT_ACTIONS,
        APP_FILES_SIDEBAR_ACTIONS,
      ],
      action: "file.navigate",
      args: [
        "/files/spaces-new",
        {
          sourceDriveId: "{driveId}",
          resources: "{selected}",
        },
      ],
      label: "Create Space from selection",
      icon: "square-function",
      priority: 82,
      category: "tertiary",
      isEnabled: {
        and: [
          {
            context: "drive.isPersonal",
            isTrue: true,
          },
          {
            context: "resources.length",
            greaterThan: 0,
          },
        ],
      },
    },
    {
      id: FILES_CONTEXT_ACTION_ENABLE_SYNC,
      type: "menuItem",
      extensionPointIds: [
        GLOBAL_FILES_CONTEXT_ACTIONS,
        GLOBAL_FILES_BATCH_ACTIONS,
        APP_FILES_SIDEBAR_ACTIONS,
        APP_FILES_SHARED_WITH_ME_BATCH_ACTIONS,
      ],
      action: "file.enable-sync",
      args: [
        "{resources.0.driveId}",
        "{resources.0.name}",
        "{ids.0}",
      ],
      label: "Enable sync",
      icon: "check",
      priority: 65,
      category: "tertiary",
      isEnabled: {
        and: [
          {
            context: "resources.length",
            greaterThan: 0,
          },
          {
            context: "resources",
            every: [{context: "isShareMount", isTrue: true}],
          },
          {
            context: "resources",
            some: [{context: "isSyncEnabled", isFalse: true}],
          },
        ],
      },
    },
    {
      id: FILES_CONTEXT_ACTION_DISABLE_SYNC,
      type: "menuItem",
      extensionPointIds: [
        GLOBAL_FILES_CONTEXT_ACTIONS,
        GLOBAL_FILES_BATCH_ACTIONS,
        APP_FILES_SIDEBAR_ACTIONS,
        APP_FILES_SHARED_WITH_ME_BATCH_ACTIONS,
      ],
      action: "file.disable-sync",
      args: [
        "{resources.0.driveId}",
        "{resources.0.id}",
      ],
      label: "Disable sync",
      icon: "ban",
      priority: 66,
      category: "tertiary",
      isEnabled: {
        and: [
          {
            context: "resources.length",
            greaterThan: 0,
          },
          {
            context: "resources",
            every: [{context: "isShareMount", isTrue: true}],
          },
          {
            context: "resources",
            some: [{context: "isSyncEnabled", isTrue: true}],
          },
        ],
      },
    },
    {
      id: FILES_CONTEXT_ACTION_FAVORITE,
      type: "menuItem",
      extensionPointIds: [
        APP_PREVIEW_TOOLBAR_ACTIONS,
        GLOBAL_FILES_CONTEXT_ACTIONS,
        GLOBAL_FILES_BATCH_ACTIONS,
        APP_FILES_SIDEBAR_ACTIONS,
      ],
      action: "file.favorite",
      args: ["{ids.0}"],
      label: "Toggle favorite",
      icon: "star",
      priority: 60,
      category: "quaternary",
      isEnabled: {
        and: [
          {
            context: "resources.length",
            greaterThan: 0,
          },
          {
            context: "capabilities.canFavorite",
            isTrue: true,
          },
          {
            context: "resources",
            every: [{context: "isTrash", isFalse: true}],
          },
          {
            context: "resources",
            every: [{context: "isSpace", isFalse: true}],
          },
        ],
      },
    },
    {
      id: FILES_SIDEBAR_ACTION_DETAILS,
      type: "menuItem",
      extensionPointIds: [
        APP_ADMIN_SETTINGS_SPACES_CONTEXT_ACTIONS,
        GLOBAL_FILES_CONTEXT_ACTIONS,
      ],
      action: "file.show-details",
      args: ["{selected}"],
      label: "Details",
      icon: "info",
      priority: 200,
      category: "quaternary",
      isEnabled: {
        context: "resources.length",
        greaterThan: 0,
      },
    },
    {
      id: FILES_CONTEXT_ACTION_TOGGLE_HIDE_SHARE,
      type: "menuItem",
      extensionPointIds: [
        GLOBAL_FILES_CONTEXT_ACTIONS,
        GLOBAL_FILES_BATCH_ACTIONS,
        APP_FILES_SIDEBAR_ACTIONS,
        APP_FILES_SHARED_WITH_ME_BATCH_ACTIONS,
      ],
      action: "file.toggle-hide-share",
      args: [
        "{resources.0.driveId}",
        "{resources.0.id}",
        "{resources.0.hiddenToggled}",
      ],
      label: "Hide / unhide share",
      icon: "eye-off",
      priority: 67,
      category: "tertiary",
      isEnabled: {
        and: [
          {
            context: "resources.length",
            greaterThan: 0,
          },
          {
            context: "resources",
            every: [{context: "isShareMount", isTrue: true}],
          },
        ],
      },
    },
    {
      id: FILES_CONTEXT_ACTION_LOCK_VAULT,
      type: "menuItem",
      extensionPointIds: [
        GLOBAL_FILES_CONTEXT_ACTIONS,
        APP_FILES_SIDEBAR_ACTIONS,
      ],
      action: "vault.lock",
      label: "Lock vault",
      icon: "lock",
      priority: 83,
      category: "tertiary",
      isEnabled: {
        and: [
          {
            context: "vault.isRoot",
            isTrue: true,
          },
          {
            context: "app.vault.unlocked",
            isTrue: true,
          },
        ],
      },
    },
    {
      id: FILES_CONTEXT_ACTION_UNLOCK_VAULT,
      type: "menuItem",
      extensionPointIds: [
        GLOBAL_FILES_CONTEXT_ACTIONS,
        APP_FILES_SIDEBAR_ACTIONS,
      ],
      action: "file.navigate",
      args: [
        "/files/vault-unlock",
        {
          root: "{vault.root}",
        },
      ],
      label: "Unlock vault",
      icon: "lock-open",
      priority: 84,
      category: "tertiary",
      isEnabled: {
        and: [
          {
            context: "vault.isRoot",
            isTrue: true,
          },
          {
            context: "app.vault.unlocked",
            isFalse: true,
          },
        ],
      },
    },
    {
      id: FILES_CONTEXT_ACTION_DOWNLOAD_FILE_FALLBACK,
      type: "menuItem",
      extensionPointIds: [GLOBAL_FILES_DEFAULT_ACTION_FALLBACK],
      action: "file.navigate",
      args: [
        "/confirm",
        {
          message: "There is no preview available for »{resources.0.name}«. Download it instead?",
          confirmLabel: "Download",
          action: "file.download",
          args: [
            "{driveId}",
            "{resources.0.value}",
          ],
          failed: "Failed to download",
        },
      ],
      label: "Download",
      icon: "download",
      priority: 11,
      category: "tertiary",
      isEnabled: {
        and: [
          {
            context: "resources.length",
            equals: 1,
          },
          {
            context: "resources.0.type",
            equals: "file",
          },
        ],
      },
    },
    {
      id: FILES_CONTEXT_ACTION_NAVIGATE,
      type: "menuItem",
      extensionPointIds: [GLOBAL_FILES_CONTEXT_ACTIONS],
      action: "file.navigate",
      args: ["{resources.0.path}"],
      label: "Open",
      icon: "folder",
      priority: 0,
      category: "primary",
      isEnabled: {
        and: [
          {
            context: "resources.length",
            equals: 1,
          },
          {
            context: "resources.0.type",
            equals: "folder",
          },
        ],
      },
    },
    {
      id: `${FILES_TRASH_ACTION_PREFIX}trash-restore`,
      type: "menuItem",
      extensionPointIds: [
        APP_FILES_TRASH_QUICK_ACTIONS,
        APP_FILES_TRASH_BATCH_ACTIONS,
      ],
      action: "trash.restore",
      args: [
        "{driveId}",
        "{resources.0.id}",
        "{resources.0.path}",
      ],
      label: "Restore",
      icon: "undo-2",
      priority: 10,
      isEnabled: {
        context: "resources.length",
        greaterThan: 0,
      },
    },
    {
      id: `${FILES_TRASH_ACTION_PREFIX}trash-delete-permanently`,
      type: "menuItem",
      extensionPointIds: [
        APP_FILES_TRASH_QUICK_ACTIONS,
        APP_FILES_TRASH_BATCH_ACTIONS,
      ],
      action: "trash.delete-permanently",
      label: "Permanently delete",
      icon: "trash-2",
      priority: 20,
      category: "tertiary",
      destructive: true,
      isEnabled: {
        context: "resources.length",
        greaterThan: 0,
      },
    },
    {
      id: `${FILES_TRASH_ACTION_PREFIX}trash-empty`,
      type: "menuItem",
      extensionPointIds: [APP_FILES_TRASH_TOOLBAR_ACTIONS],
      action: "file.navigate",
      args: [
        "/confirm",
        {
          message: "Are you sure you want to permanently delete the items in the trash bin? You can't undo this action.",
          confirmLabel: "Empty trash bin",
          destructive: true,
          action: "trash.empty",
          args: ["{driveId}"],
          failed: "Failed to empty trash bin",
        },
      ],
      label: "Empty trash bin",
      icon: "trash-2",
      priority: 30,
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
