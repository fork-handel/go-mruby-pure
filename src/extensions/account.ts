import {
  APP_NAVITEMS,
  APP_RUNTIME_HEADER_APP_MENU,
  APP_RUNTIME_PREFERENCES_PANELS,
} from "@plaatfm/extension-system/extension-points";
import { ACCOUNT_NAV_ITEMS, RUNTIME_PREFERENCES_PANELS_APP_TOKENS } from "@/constants";
import { registerExtension } from "@plaatfm/extension-system/extension-types";
import type { Rule } from "@plaatfm/extension-system/visibility";
import AppTokensPanel from "@/components/logged_in/account/AppTokensPanel";

/**
 * Registered by this file:
 *
 * app.account.menuItem                                                   appMenuItem       app.runtime.header.app-menu
 * com.github.opencloud-eu.web.account.navItems.settings                  sidebarNav        app.navItems
 * com.github.opencloud-eu.web.runtime.preferences-panels.app-tokens      accountExtension  app.runtime.preferences.panels
 * com.github.opencloud-eu.web.runtime.preferences-panels.app-tokens.nav  sidebarNav        app.navItems
 *
 * The account area is host code (src/app/(logged_in)/(home)/account/),
 * not an extension — App Tokens included. These registrations are the
 * host announcing itself and its one panel, in the same builtin style
 * as search/sidebar/copilot.
 */

const APPID = "account";

/** The nav is the account area's own: it belongs to whoever's screen is open. */
const isVisible: Rule = { context: "app.navigation.app", equals: APPID };

export function registerAccountExtensions() {
  return registerExtension(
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
  );
}
