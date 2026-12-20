// The office app: WOPI editors (Collabora, OnlyOffice, M365) and Collabora's
// font management. One app, whatever `/app/list` reports -- a provider is a
// claim this app makes, not an app of its own.
//
// Its claims cannot be static: they arrive with `/app/list`, which is why
// `initialize` loads them and `setAppExtensions` adds them afterwards.
import {
  APP_NAVITEMS,
  APP_RUNTIME_PRIMARY_ACTION,
} from "@/extension-system/extension-points";
import { ADMIN_SETTINGS_LEFT_NAV_OFFICE } from "@/constants";
import { defineApp } from "@/extension-system/internal/app";
import { inAdminSettings } from "@/extensions/admin-settings/inAdminSettings";
import UploadFontButton from "@/extensions/office/components/primary-action/UploadFontButton";
import { loadProviders } from "@/extensions/office/providers";

/**
 * Registered by this file:
 *
 * com.github.opencloud-eu.web.admin-settings.left-nav.office  sidebarNav       app.navItems
 * app.office.primary-action.upload-font                       customComponent  app.runtime.primary-action
 */
export default defineApp({
  setup: () => ({
    appInfo: {
      name: "Office",
      icon: "file-text",
    },
    initialize: () => {},
    // web-app-office-settings/src/index.ts:17 -- a separate app contributing
    // one nav entry into admin-settings, which is the only way its screen at
    // /admin-settings/fonts is reachable. The id stays upstream's; the screen
    // only manages Collabora's fonts, so that is what it is called.
    extensions: [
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
    ],
  }),
});

export { default as OfficeSettings } from "@/extensions/office/components/OfficeSettings";
export { useFonts } from "@/extensions/office/use_fonts";
export { fetchFonts, uploadFont, deleteFont } from "@/extensions/office/fonts_actions";
export { loadProviders, OFFICE_APP_ID } from "@/extensions/office/providers";
