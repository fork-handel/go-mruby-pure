import type { Rule } from "@plaatfm/extension-system/visibility";

/** The nav is the app's own: it belongs to whoever's screen is open. */
export const inAdminSettings: Rule = { context: "app.navigation.app", equals: "admin-settings" };
