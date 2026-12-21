import { APP_RUNTIME_SIDEBAR } from "@plaatfm/extension-system/extension-points";
import PlacesSidebar from "@/components/logged_in/shell/sidebar/PlacesSidebar";
import { registerExtension } from "@plaatfm/extension-system/extension-types";

/**
 * Registered by this file:
 *
 * com.github.opencloud-eu.web.runtime.sidebar.places  customComponent  app.runtime.sidebar
 */
export function registerSidebar() {
  return registerExtension({
    id: "com.github.opencloud-eu.web.runtime.sidebar.places",
    type: "customComponent",
    extensionPointIds: [APP_RUNTIME_SIDEBAR],
    isVisible: { context: "app.navigation.viewing", isFalse: true },
    render: PlacesSidebar,
  });
}
