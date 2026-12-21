import {
  APP_NAVITEMS,
  APP_RUNTIME_HEADER_APP_MENU,
  APP_RUNTIME_PRIMARY_ACTION,
} from "@plaatfm/extension-system/extension-points";
import NewGroupButton from "@/components/logged_in/admin-settings/primary-action/NewGroupButton";
import NewSpaceButton from "@/components/logged_in/admin-settings/primary-action/NewSpaceButton";
import NewUserButton from "@/components/logged_in/admin-settings/primary-action/NewUserButton";
import { inAdminSettings } from "@plaatfm/extension-system/inAdminSettings";
import { registerExtension } from "@plaatfm/extension-system/extension-types";
import type { Rule } from "@plaatfm/extension-system/visibility";

/**
 * Registered by this file:
 *
 * app.admin-settings.menuItem               appMenuItem      app.runtime.header.app-menu
 * app.admin-settings.primary-action.users   customComponent  app.runtime.primary-action
 * app.admin-settings.primary-action.groups  customComponent  app.runtime.primary-action
 * app.admin-settings.primary-action.spaces  customComponent  app.runtime.primary-action
 * app.admin-settings.nav.general            sidebarNav       app.navItems
 * app.admin-settings.nav.users              sidebarNav       app.navItems
 * app.admin-settings.nav.groups             sidebarNav       app.navItems
 * app.admin-settings.nav.spaces             sidebarNav       app.navItems
 * app.admin-settings.nav.apps               sidebarNav       app.navItems
 *
 * The admin-settings area is host code (src/app/(logged_in)/(home)/admin-settings/),
 * not an extension. These registrations are the host announcing itself
 * and its per-screen primary actions, in builtin style.
 */

/**
 * web-app-admin-settings/src/index.ts gates each nav item on `read-all` for
 * its own subject, so a Space Admin sees Spaces and not Users. The rules
 * read `state/abilities`, which is a store and therefore a rule context.
 */
const withPermission = (rule: string): Rule => ({
  and: [inAdminSettings, { context: "app.abilities.rules", contains: rule }],
});

/**
 * The primary action belongs to the screen that is open, so the button is
 * contributed per screen and gated on the route -- the same slot the files app
 * fills with its "New", and contacts and tasks with theirs.
 */
const onScreen = (path: string, rule: string): Rule => ({
  and: [
    { context: "app.navigation.route", startsWith: `/admin-settings/${path}` },
    { context: "app.abilities.rules", contains: rule },
  ],
});

/**
 * Upstream's `menuItemAvailable`: the entry is contributed at all only when
 * the account can read one of the four subjects the app administers, so a
 * plain user never sees Administration in the app menu.
 */
const canAdminister: Rule = {
  context: "app.abilities.rules",
  containsSome: ["read-all:Setting", "read-all:Account", "read-all:Group", "read-all:Drive"],
};

export function registerAdminSettingsExtensions() {
  return registerExtension(
    {
      id: "app.admin-settings.menuItem",
      type: "appMenuItem",
      extensionPointIds: [APP_RUNTIME_HEADER_APP_MENU],
      isVisible: canAdminister,
      label: () => "Administration",
      color: "#2b2b2b",
      icon: "settings",
      section: "settings",
      priority: 10,
      href: "/admin-settings",
    },
    {
      id: "app.admin-settings.primary-action.users",
      type: "customComponent",
      extensionPointIds: [APP_RUNTIME_PRIMARY_ACTION],
      isVisible: onScreen("users", "read-all:Account"),
      render: NewUserButton,
    },
    {
      id: "app.admin-settings.primary-action.groups",
      type: "customComponent",
      extensionPointIds: [APP_RUNTIME_PRIMARY_ACTION],
      isVisible: onScreen("groups", "read-all:Group"),
      render: NewGroupButton,
    },
    {
      id: "app.admin-settings.primary-action.spaces",
      type: "customComponent",
      extensionPointIds: [APP_RUNTIME_PRIMARY_ACTION],
      isVisible: onScreen("spaces", "read-all:Drive"),
      render: NewSpaceButton,
    },
    {
      id: "app.admin-settings.nav.general",
      type: "sidebarNav",
      extensionPointIds: [APP_NAVITEMS],
      isVisible: withPermission("read-all:Setting"),
      label: () => "General",
      icon: "settings",
      href: "/admin-settings/general",
      priority: 10,
    },
    {
      id: "app.admin-settings.nav.users",
      type: "sidebarNav",
      extensionPointIds: [APP_NAVITEMS],
      isVisible: withPermission("read-all:Account"),
      label: () => "Users",
      icon: "user",
      href: "/admin-settings/users",
      priority: 20,
    },
    {
      id: "app.admin-settings.nav.groups",
      type: "sidebarNav",
      extensionPointIds: [APP_NAVITEMS],
      isVisible: withPermission("read-all:Group"),
      label: () => "Groups",
      icon: "users",
      href: "/admin-settings/groups",
      priority: 30,
    },
    {
      id: "app.admin-settings.nav.spaces",
      type: "sidebarNav",
      extensionPointIds: [APP_NAVITEMS],
      isVisible: withPermission("read-all:Drive"),
      label: () => "Spaces",
      icon: "grid-2x2",
      href: "/admin-settings/spaces",
      priority: 40,
    },
    {
      id: "app.admin-settings.nav.apps",
      type: "sidebarNav",
      extensionPointIds: [APP_NAVITEMS],
      isVisible: withPermission("read-all:Setting"),
      label: () => "Apps",
      icon: "puzzle",
      href: "/admin-settings/apps",
      priority: 50,
    },
  );
}
