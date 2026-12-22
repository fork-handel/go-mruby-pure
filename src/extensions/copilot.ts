import { APP_RUNTIME_HEADER_RIGHT } from "@plaatfm/extension-system/extension-points";
import CopilotLauncher from "@/components/shell/copilot/CopilotLauncher";
import { COPILOT_LAUNCHER } from "@plaatfm/core/constants";
import { registerExtension } from "@plaatfm/extension-system/extension-types";

/**
 * Registered by this file:
 *
 * com.github.opencloud-eu.web.app.copilot.launcher  customComponent  app.runtime.header.right
 */

export function registerCopilotExtensions() {
  const unregisterLauncher = registerExtension({
    id: COPILOT_LAUNCHER,
    type: "customComponent",
    extensionPointIds: [APP_RUNTIME_HEADER_RIGHT],
    render: CopilotLauncher,
  });

  return unregisterLauncher;
}
