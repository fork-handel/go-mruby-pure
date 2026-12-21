import {useMemo, useSyncExternalStore} from "react";
import {useServerUrl} from "@/context/server";
import {extensionState} from "@plaatfm/extension-system/extension-types";
import {evaluate} from "@plaatfm/extension-system/visibility";
import {getAbilitiesState, getAbilitiesSubject} from "@/store/abilities_store";
import {observeRoute, getNavigation} from "@/store/route_store";
import {subject as vaultSubject, getVaultRoot, isVaultUnlocked} from "@/store/vault_store";
import type {
  AccountExtension,
  AppMenuItemExtension,
  MenuItemExtension,
  CopilotToolExtension,
  CustomComponentExtension,
  ExtensionPoint,
  ExtensionType,
  Filterable,
  FolderViewExtension,
  ResourceIndicatorExtension,
  SearchExtension,
  SidebarNavExtension,
  SidebarPanelExtension,
  VaultExtension,
} from "@plaatfm/extension-system/extension-types";

import {debug} from "@plaatfm/ui/debug";

/**
 * What each kind of extension hands its host. Where the extension wraps a
 * payload, the host gets the payload; where it is the payload, it gets itself.
 */
type Payloads = {
  folderView: FolderViewExtension["folderView"];
  sidebarPanel: SidebarPanelExtension["panel"];
  search: SearchExtension["searchProvider"];
  resourceIndicator: ResourceIndicatorExtension["indicator"];
  vault: VaultExtension["vault"];
  appMenuItem: AppMenuItemExtension;
  menuItem: MenuItemExtension;
  customComponent: CustomComponentExtension;
  sidebarNav: SidebarNavExtension;
  accountExtension: AccountExtension;
  copilotTool: CopilotToolExtension;
};

/**
 * Every extension point, with the id an extension targets it by. The ids are
 * OpenCloud Web's, verbatim — they are the contract.
 */

/** Points are private; an app or extension names one by its id constant. */
export type PointId = (typeof POINTS)[number]["id"];

/** The ids of the points that take one kind of extension. */
export type PointIdOf<T extends ExtensionType> = Extract<(typeof POINTS)[number], { extensionType: T }>["id"];

/** What a point with this id takes. */
export type PointType<I extends PointId> = Extract<(typeof POINTS)[number], { id: I }>["extensionType"];

const log = debug("plaat:extensions");

export const APP_RUNTIME_HEADER_APP_MENU                      = "app.runtime.header.app-menu";
export const APP_RUNTIME_PREFERENCES_PANELS                   = "app.runtime.preferences.panels";
export const APP_RUNTIME_GLOBAL_PROGRESS_BAR                  = "app.runtime.global-progress-bar";
export const APP_RUNTIME_SNACKBARS                            = "app.runtime.snackbars";
export const APP_RUNTIME_PRIMARY_ACTION                       = "app.runtime.primary-action";
export const APP_RUNTIME_FLOATING_ACTION                      = "app.runtime.floating-action";
/** The window's navigation pane. Nothing registered = no pane at all. */
export const APP_RUNTIME_SIDEBAR                              = "app.runtime.sidebar";
/** The window's details pane. Nothing registered = no pane at all. */
export const APP_RUNTIME_DETAILS                              = "app.runtime.details";
export const APP_RUNTIME_HEADER_LEFT                          = "app.runtime.header.left";
export const APP_RUNTIME_HEADER_CENTER                        = "app.runtime.header.center";
export const APP_RUNTIME_HEADER_RIGHT                         = "app.runtime.header.right";
export const APP_NAVITEMS                                     = "app.navItems";
export const APP_HEADER_SIDEBAR_START                         = "app.header.sidebar.start";
export const APP_HEADER_SIDEBAR_END                           = "app.header.sidebar.end";
export const APP_HEADER_START                                 = "app.header.start";
export const APP_HEADER_LOCATION                              = "app.header.location";
export const APP_HEADER_END                                   = "app.header.end";
export const APP_SIDEBAR_NAV_MAIN                             = "app.sidebar-nav.main";
export const APP_SIDEBAR_NAV_BOTTOM                           = "app.sidebar-nav.bottom";
export const APP_FILES_UPLOAD_MENU                            = "app.files.upload-menu";
export const APP_FILES_QUICK_ACTIONS                          = "app.files.quick-actions";
export const APP_FILES_TRASH_QUICK_ACTIONS                    = "app.files.trash-quick-actions";
export const GLOBAL_FILES_BATCH_ACTIONS                       = "global.files.batch-actions";
export const GLOBAL_SPACES_BATCH_ACTIONS                      = "global.spaces.batch-actions";
export const GLOBAL_SPACES_SIDEBAR_ACTIONS                    = "global.spaces.sidebar-actions";
export const GLOBAL_SPACES_CREATE_ACTIONS                     = "global.spaces.create-actions";
export const APP_FILES_WHITESPACE_CONTEXT_ACTIONS             = "app.files.whitespace-context-actions";
export const APP_FILES_SHARED_WITH_ME_BATCH_ACTIONS           = "app.files.shared-with-me.batch-actions";
export const APP_FILES_TRASH_BATCH_ACTIONS                    = "app.files.trash-batch-actions";
export const APP_FILES_TRASH_TOOLBAR_ACTIONS                  = "app.files.trash-toolbar-actions";
export const GLOBAL_FILES_CONTEXT_ACTIONS                     = "global.files.context-actions";
export const GLOBAL_FILES_DEFAULT_ACTION_FALLBACK             = "global.files.default-action-fallback";
export const GLOBAL_FILES_RESOURCE_TABLE_ACTIONS              = "global.files.resource-table-actions";
export const GLOBAL_FILES_SIDEBAR                             = "global.files.sidebar";
export const APP_FILES_SIDEBAR_ACTIONS                        = "app.files.sidebar.actions";
export const APP_FILES_FOLDER_VIEWS_FOLDER                    = "app.files.folder-views.folder";
export const APP_FILES_FOLDER_VIEWS_FAVORITES                 = "app.files.folder-views.favorites";
export const APP_FILES_FOLDER_VIEWS_PROJECT_SPACES            = "app.files.folder-views.project-spaces";
export const APP_FILES_FOLDER_VIEWS_TRASH                     = "app.files.folder-views.trash";
export const APP_FILES_FOLDER_VIEWS_TRASH_OVERVIEW            = "app.files.folder-views.trash-overview";
export const APP_FILES_FOLDER_VIEWS_SHARED_VIA_LINK           = "app.files.folder-views.shared-via-link";
export const APP_FILES_FOLDER_VIEWS_SHARED_WITH_OTHERS        = "app.files.folder-views.shared-with-others";
export const APP_FILES_FOLDER_VIEWS_SHARED_WITH_ME            = "app.files.folder-views.shared-with-me";
export const APP_FILES_FOLDER_VIEWS_SEARCH                    = "app.files.folder-views.search";
export const APP_FILES_SIDEBAR_FILE_DETAILS_TABLE             = "app.files.sidebar.file-details.table";
export const APP_FILES_SIDEBAR_SHARES_PANEL_SHARED_WITH_TOP   = "app.files.sidebar.shares-panel.shared-with.top";
export const APP_FILES_SIDEBAR_SHARES_PANEL_SHARED_WITH_BOTTOM= "app.files.sidebar.shares-panel.shared-with.bottom";
export const APP_FILES_SIDEBAR_SPACE_DETAILS_TABLE            = "app.files.sidebar.space-details.table";
export const GLOBAL_FILES_RESOURCE_INDICATOR                  = "global.files.resource-indicator";
export const APP_ADMIN_SETTINGS_SPACES_CREATE                 = "app.admin-settings.spaces.create";
export const APP_ADMIN_SETTINGS_SPACES_CONTEXT_ACTIONS        = "app.admin-settings.spaces.context-actions";
export const APP_ADMIN_SETTINGS_SPACES_SIDEBAR_ACTIONS        = "app.admin-settings.spaces.sidebar-actions";
export const APP_ADMIN_SETTINGS_SPACES_BATCH_ACTIONS          = "app.admin-settings.spaces.batch-actions";
export const APP_PREVIEW_TOOLBAR_ACTIONS                      = "app.preview.toolbar-actions";
export const APP_SEARCH_PROVIDER                              = "app.search.provider";
export const APP_RCLONE_CRYPT_VAULT                           = "app.rclone-crypt.vault";
export const APP_COPILOT_TOOLS                                = "app.copilot.tools";

export const POINTS = [
  { id: APP_RUNTIME_HEADER_APP_MENU,                       extensionType: "appMenuItem",       multiple: true },
  { id: APP_RUNTIME_PREFERENCES_PANELS,                    extensionType: "accountExtension",  multiple: true },
  { id: APP_RUNTIME_GLOBAL_PROGRESS_BAR,                   extensionType: "customComponent" },
  { id: APP_RUNTIME_SNACKBARS,                             extensionType: "customComponent",   multiple: true },
  { id: APP_RUNTIME_PRIMARY_ACTION,                        extensionType: "customComponent" },
  { id: APP_RUNTIME_FLOATING_ACTION,                       extensionType: "customComponent" },
  { id: APP_RUNTIME_SIDEBAR,                               extensionType: "customComponent",   multiple: false },
  { id: APP_RUNTIME_DETAILS,                               extensionType: "customComponent",   multiple: false },
  { id: APP_RUNTIME_HEADER_LEFT,                           extensionType: "customComponent",   multiple: true },
  { id: APP_RUNTIME_HEADER_CENTER,                         extensionType: "customComponent",   multiple: true },
  { id: APP_RUNTIME_HEADER_RIGHT,                          extensionType: "customComponent",   multiple: true },
  { id: APP_NAVITEMS,                                      extensionType: "sidebarNav",        multiple: true },
  { id: APP_HEADER_SIDEBAR_START,                          extensionType: "customComponent",   multiple: true },
  { id: APP_HEADER_SIDEBAR_END,                            extensionType: "customComponent",   multiple: true },
  { id: APP_HEADER_START,                                  extensionType: "customComponent",   multiple: true },
  { id: APP_HEADER_LOCATION,                               extensionType: "customComponent",   multiple: true },
  { id: APP_HEADER_END,                                    extensionType: "customComponent",   multiple: true },
  { id: APP_SIDEBAR_NAV_MAIN,                              extensionType: "customComponent",   multiple: true },
  { id: APP_SIDEBAR_NAV_BOTTOM,                            extensionType: "customComponent",   multiple: true },
  { id: APP_FILES_UPLOAD_MENU,                             extensionType: "menuItem"   ,            multiple: true },
  { id: APP_FILES_QUICK_ACTIONS,                           extensionType: "menuItem"   ,            multiple: true },
  { id: APP_FILES_TRASH_QUICK_ACTIONS,                     extensionType: "menuItem"   ,            multiple: true },
  { id: GLOBAL_FILES_BATCH_ACTIONS,                        extensionType: "menuItem"   ,            multiple: true },
  { id: GLOBAL_SPACES_BATCH_ACTIONS,                       extensionType: "menuItem"   ,            multiple: true },
  { id: GLOBAL_SPACES_SIDEBAR_ACTIONS,                     extensionType: "menuItem"   ,            multiple: true },
  { id: GLOBAL_SPACES_CREATE_ACTIONS,                      extensionType: "menuItem"   ,            multiple: true },
  { id: APP_FILES_WHITESPACE_CONTEXT_ACTIONS,              extensionType: "menuItem"   ,            multiple: true },
  { id: APP_FILES_SHARED_WITH_ME_BATCH_ACTIONS,            extensionType: "menuItem"   ,            multiple: true },
  { id: APP_FILES_TRASH_BATCH_ACTIONS,                     extensionType: "menuItem"   ,            multiple: true },
  { id: APP_FILES_TRASH_TOOLBAR_ACTIONS,                   extensionType: "menuItem"   ,            multiple: true },
  { id: GLOBAL_FILES_CONTEXT_ACTIONS,                      extensionType: "menuItem"   ,            multiple: true },
  { id: GLOBAL_FILES_DEFAULT_ACTION_FALLBACK,              extensionType: "menuItem"    },
  { id: GLOBAL_FILES_RESOURCE_TABLE_ACTIONS,               extensionType: "menuItem"   ,            multiple: true },
  { id: GLOBAL_FILES_SIDEBAR,                              extensionType: "sidebarPanel",      multiple: true },
  { id: APP_FILES_SIDEBAR_ACTIONS,                         extensionType: "menuItem"   ,            multiple: true },
  { id: APP_FILES_FOLDER_VIEWS_FOLDER,                     extensionType: "folderView",                         userPreference: { label: "Default folder view", description: "Choose which view opens folders in by default" } },
  { id: APP_FILES_FOLDER_VIEWS_FAVORITES,                  extensionType: "folderView" },
  { id: APP_FILES_FOLDER_VIEWS_PROJECT_SPACES,             extensionType: "folderView" },
  { id: APP_FILES_FOLDER_VIEWS_TRASH,                      extensionType: "folderView" },
  { id: APP_FILES_FOLDER_VIEWS_TRASH_OVERVIEW,             extensionType: "folderView" },
  { id: APP_FILES_FOLDER_VIEWS_SHARED_VIA_LINK,            extensionType: "folderView" },
  { id: APP_FILES_FOLDER_VIEWS_SHARED_WITH_OTHERS,         extensionType: "folderView" },
  { id: APP_FILES_FOLDER_VIEWS_SHARED_WITH_ME,             extensionType: "folderView" },
  { id: APP_FILES_FOLDER_VIEWS_SEARCH,                     extensionType: "folderView" },
  { id: APP_FILES_SIDEBAR_FILE_DETAILS_TABLE,              extensionType: "customComponent",   multiple: true },
  { id: APP_FILES_SIDEBAR_SHARES_PANEL_SHARED_WITH_TOP,    extensionType: "customComponent",   multiple: true },
  { id: APP_FILES_SIDEBAR_SHARES_PANEL_SHARED_WITH_BOTTOM, extensionType: "customComponent",   multiple: true },
  { id: APP_FILES_SIDEBAR_SPACE_DETAILS_TABLE,             extensionType: "customComponent",   multiple: true },
  { id: GLOBAL_FILES_RESOURCE_INDICATOR,                   extensionType: "resourceIndicator", multiple: true },
  { id: APP_ADMIN_SETTINGS_SPACES_CREATE,                  extensionType: "menuItem"    },
  { id: APP_ADMIN_SETTINGS_SPACES_CONTEXT_ACTIONS,         extensionType: "menuItem"   ,            multiple: true },
  { id: APP_ADMIN_SETTINGS_SPACES_SIDEBAR_ACTIONS,         extensionType: "menuItem"   ,            multiple: true },
  { id: APP_ADMIN_SETTINGS_SPACES_BATCH_ACTIONS,           extensionType: "menuItem"   ,            multiple: true },
  { id: APP_PREVIEW_TOOLBAR_ACTIONS,                       extensionType: "menuItem"   ,            multiple: true },
  { id: APP_SEARCH_PROVIDER,                               extensionType: "search",            multiple: true },
  { id: APP_RCLONE_CRYPT_VAULT,                            extensionType: "vault",             multiple: true },
  { id: APP_COPILOT_TOOLS,                                 extensionType: "copilotTool",       multiple: true },
] as const satisfies readonly ExtensionPoint<ExtensionType>[];

let points: ExtensionPoint<ExtensionType>[] = [];

/** Points are data: registering an id again replaces it. */
export function registerExtensionPoint(point: ExtensionPoint<ExtensionType>) {
  points = [...points.filter((p) => p.id !== point.id), point];
}

/** web's `getExtensionPoints`: the live list, which account/apps.tsx needs to enumerate preferences. */
export function getExtensionPoints(options: { extensionType?: ExtensionType } = {}) {
  return points.filter(
    (p) => options.extensionType === undefined || p.extensionType === options.extensionType,
  );
}

export function getExtensionPointById(id: string) {
  return points.find((p) => p.id === id);
}

for (const point of POINTS) registerExtensionPoint(point);


/** The field holding the payload, for the kinds that wrap one. */
const PAYLOAD_FIELD: Partial<Record<ExtensionType, string>> = {
  folderView: "folderView",
  sidebarPanel: "panel",
  search: "searchProvider",
  resourceIndicator: "indicator",
  vault: "vault",
};

export const getAppContext = (serverUrl?: string) => ({
  navigation: getNavigation(),
  vault: {unlocked: isVaultUnlocked(), root: getVaultRoot()},
  abilities: getAbilitiesState(serverUrl),
});

const matching = (id: string, items: readonly Filterable[], serverUrl?: string) => {
  const type = getExtensionPointById(id)?.extensionType;
  const app = getAppContext(serverUrl);
  return items.filter(
    (e) =>
      e.type === type && e.extensionPointIds.includes(id) && evaluate(e.isVisible, {app}),
  );
};

const subscribeExtensions = (onChange: () => void) => {
  const sub = extensionState.subscribe(onChange);
  return () => sub.unsubscribe();
};
const getExtensionsSnapshot = () => extensionState.value;

const subscribeApp = (serverUrl: string) => (onChange: () => void) => {
  const subs = [
    observeRoute().subscribe(onChange),
    getAbilitiesSubject(serverUrl).subscribe(onChange),
    vaultSubject.subscribe(onChange),
  ];
  return () => subs.forEach((sub) => sub.unsubscribe());
};

/** The payload a point hands out, which for most kinds is the extension itself. */
const payload = (id: string, e: Filterable) => {
  const type = getExtensionPointById(id)?.extensionType;
  const field = type && PAYLOAD_FIELD[type];
  return field ? (e as unknown as Record<string, unknown>)[field] : e;
};

/**
 * What is registered at a point, keyed by the point's own extension type:
 * `const { action } = useExtensionPoint(GLOBAL_FILES_CONTEXT_ACTIONS)`.
 */
export function useExtensionPoint<I extends PointId>(id: I) {
  const serverUrl = useServerUrl();
  const items = useSyncExternalStore(subscribeExtensions, getExtensionsSnapshot, getExtensionsSnapshot);
  const type = getExtensionPointById(id)!.extensionType;
  const here = useMemo(
    () => items.filter((e) => e.type === type && e.extensionPointIds.includes(id)),
    [items, type, id],
  );
  const subscribe = useMemo(() => subscribeApp(serverUrl), [serverUrl]);

  // What is subscribed to is the rules' verdict, not the state behind it: this
  // hook runs once per row, and snapshotting the store tree there allocated all
  // of it on every write. A point whose extensions carry no rule reads nothing.
  const passing = useSyncExternalStore(subscribe, () => {
    const app = getAppContext(serverUrl);
    return here.filter((e) => evaluate(e.isVisible, {app})).map((e) => e.id).join("\u0000");
  });
  log("useExtensionPoint", id, passing ? passing.split("\u0000").length : 0, "of", items.length);

  return useMemo(() => {
    const visible = new Set(passing ? passing.split("\u0000") : []);
    return { [type]: here.filter((e) => visible.has(e.id)).map((e) => payload(id, e)) };
  }, [id, type, here, passing]) as {
    [K in PointType<I>]: Payloads[K][];
  };
}

/** The same, for code that is not a component. */
export function extensionPoint<I extends PointId>(id: I, serverUrl?: string) {
  return { [getExtensionPointById(id)!.extensionType]: matching(id, extensionState.value, serverUrl).map((e) => payload(id, e)) } as {
    [K in PointType<I>]: Payloads[K][];
  };
}
