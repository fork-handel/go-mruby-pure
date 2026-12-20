import {
  APP_NAVITEMS,
  APP_RUNTIME_HEADER_APP_MENU,
  APP_RUNTIME_PREFERENCES_PANELS,
} from "@/extension-system/extension-points";
import { ACCOUNT_NAV_ITEMS, RUNTIME_PREFERENCES_PANELS_APP_TOKENS } from "@/constants";
import { defineApp } from "@/extension-system/internal/app";
import type { Rule } from "@/extension-system/visibility";
import AppTokensPanel from "@/extensions/user-settings/components/AppTokensPanel";

/**
 * Registered by this file:
 *
 * app.account.menuItem                                                   appMenuItem       app.runtime.header.app-menu
 * com.github.opencloud-eu.web.account.navItems.settings                  sidebarNav        app.navItems
 * com.github.opencloud-eu.web.runtime.preferences-panels.app-tokens      accountExtension  app.runtime.preferences.panels
 * com.github.opencloud-eu.web.runtime.preferences-panels.app-tokens.nav  sidebarNav        app.navItems
 */

const APPID = "account";

/** The nav is the app's own: it belongs to whoever's screen is open. */
const isVisible: Rule = { context: "app.navigation.app", equals: APPID };

/**
 * The user's own settings -- accountLayout.vue and the pages under it. Its
 * routes stay at /account, which is the path web-runtime serves them from and
 * what every link to them already says.
 *
 * The nav is accountLayout.vue's: the fixed Settings entry, plus one per
 * `accountExtension` pointing at `account/extension?extension-id=…`, which is
 * how a panel contributed rather than routed gets into the nav at all.
 * web-runtime contributes exactly one, App Tokens.
 */
export default defineApp({
  setup: () => ({
    appInfo: {
      name: "Settings",
      icon: "settings",
      extensions: [],
    },
    extensions: [
      {
        id: "app.account.menuItem",
        type: "appMenuItem",
        extensionPointIds: [APP_RUNTIME_HEADER_APP_MENU],
        label: () => "Preferences",
        color: "#3584e4",
        icon: "user",
        section: "settings",
        priority: 20,
        href: "/account",
      },
      {
        id: `${ACCOUNT_NAV_ITEMS}.settings`,
        type: "sidebarNav",
        extensionPointIds: [APP_NAVITEMS],
        isVisible,
        label: () => "Settings",
        icon: "settings",
        href: "/account",
        priority: 10,
      },
      // Vue gates this on capabilityStore.supportRadicale; that flag isn't in
      // Capabilities (src/api/ocs.ts) yet, so it's always shown — calendar.tsx
      // itself probes `.well-known/caldav` and reports unavailability inline.
      {
        id: RUNTIME_PREFERENCES_PANELS_APP_TOKENS,
        type: "accountExtension",
        extensionPointIds: [APP_RUNTIME_PREFERENCES_PANELS],
        label: () => "App Tokens",
        icon: "key",
        component: AppTokensPanel,
      },
      {
        id: `${RUNTIME_PREFERENCES_PANELS_APP_TOKENS}.nav`,
        type: "sidebarNav",
        extensionPointIds: [APP_NAVITEMS],
        isVisible,
        label: () => "App Tokens",
        icon: "key",
        href: `/account/extension?extension-id=${encodeURIComponent(RUNTIME_PREFERENCES_PANELS_APP_TOKENS)}`,
        priority: 35,
      },
    ],
  }),
});
