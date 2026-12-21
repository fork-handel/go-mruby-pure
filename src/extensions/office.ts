import {
  APP_NAVITEMS,
  APP_RUNTIME_PRIMARY_ACTION,
} from "@plaatfm/extension-system/extension-points";
import { ADMIN_SETTINGS_LEFT_NAV_OFFICE } from "@/constants";
import { registerExtension } from "@plaatfm/extension-system/extension-types";
import { inAdminSettings } from "@plaatfm/extension-system/inAdminSettings";
import { registerUploadMenu } from "@plaatfm/extension-system/uploadMenu";
import {
  appNames,
  getMimeTypes,
  mimeTypesForApp,
} from "@plaatfm/extension-system/external-preview/api/appProvider";
import { registerApp, setAppExtensions, type ApplicationFileExtension } from "@/store/apps_store";
import DatabaseManager from "@/database/manager";
import UploadFontButton from "@/components/logged_in/admin-settings/fonts/UploadFontButton";

/**
 * Office configuration: the external preview providers a server offers,
 * plus the Collabora fonts settings page in admin-settings.
 *
 * There is deliberately no office *package* and no office preview
 * handler: the providers are external apps (their configuration will
 * come from a config endpoint / postMessage once that question is
 * settled; until then /app/list is the configuration source), and the
 * preview route renders the generic external frame for any claim with
 * no registered internal handler. This file is the app's declaration
 * of how those external claims are registered.
 *
 * Registered by this file:
 *
 * com.github.opencloud-eu.web.admin-settings.left-nav.office  sidebarNav       app.navItems
 * app.office.primary-action.upload-font                       customComponent  app.runtime.primary-action
 */

export const OFFICE_APP_ID = "office";

export function registerOfficeExtensions() {
  registerApp({ id: OFFICE_APP_ID, name: "Office", icon: "file-text" });
  void loadProviders();
  return registerExtension(
    {
      id: ADMIN_SETTINGS_LEFT_NAV_OFFICE,
      type: "sidebarNav",
      extensionPointIds: [APP_NAVITEMS],
      isVisible: inAdminSettings,
      label: () => "Fonts",
      icon: "type",
      href: "/admin-settings/fonts",
      priority: 60,
    },
    {
      id: "app.office.primary-action.upload-font",
      type: "customComponent",
      extensionPointIds: [APP_RUNTIME_PRIMARY_ACTION],
      isVisible: {
        context: "app.navigation.route",
        startsWith: "/admin-settings/fonts",
      },
      render: UploadFontButton,
    },
  );
}

/**
 * The claims `/app/list` reports, as the office app's own. A server without
 * the app-provider answers 404, which is not an error -- there simply are no
 * external editors.
 */
export async function loadProviders(serverUrl?: string) {
  const resolvedServerUrl = serverUrl ?? (await DatabaseManager.getActiveServerUrl());
  const mimeTypes = resolvedServerUrl
    ? await getMimeTypes(resolvedServerUrl).catch(() => [])
    : [];
  const claims: ApplicationFileExtension[] = [];

  for (const appName of appNames(mimeTypes)) {
    for (const mimeType of mimeTypesForApp(mimeTypes, appName)) {
      const provider = mimeType.app_providers.find((p) => p.name === appName)!;
      claims.push({
        extension: mimeType.ext,
        label: () => provider.name,
        icon: provider.icon,
        name: provider.name,
        mimeType: mimeType.mime_type,
        secureView: provider.secure_view,
        // Every external preview opens in the one preview route, which
        // renders the generic external frame for this claim.
        routeName: "preview",
        hasPriority: mimeType.default_application === provider.name,
        ...(mimeType.allow_creation && {
          newFileMenu: { menuTitle: () => mimeType.name ?? mimeType.ext ?? appName },
        }),
      });
    }
  }

  setAppExtensions(OFFICE_APP_ID, claims);

  // The + New entries derive from these claims, and the menu's extensions were
  // registered before this resolved.
  registerUploadMenu();
  return mimeTypes;
}
