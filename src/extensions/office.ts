import {
  APP_NAVITEMS,
  APP_RUNTIME_PRIMARY_ACTION,
} from "@plaatfm/extension-system/extension-points";
import { ADMIN_SETTINGS_LEFT_NAV_OFFICE } from "@plaatfm/core/constants";
import { registerExtension } from "@plaatfm/extension-system/extension-types";
import { inAdminSettings } from "@plaatfm/extension-system/inAdminSettings";
import UploadFontButton from "@/screens/logged_in/admin-settings/fonts/UploadFontButton";

/**
 * Registered by this file:
 *
 * com.github.opencloud-eu.web.admin-settings.left-nav.office  sidebarNav       app.navItems
 * app.office.primary-action.upload-font                       customComponent  app.runtime.primary-action
 */

export function registerOfficeExtensions() {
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
