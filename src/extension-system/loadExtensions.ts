import { POINTS } from "@/extension-system/extension-points";
import { watchChrome } from "@/extension-system/external-iframe/chrome";
import { coreClosures, registerClosures } from "@/extension-system/external-iframe/closures";
import { watchContributions } from "@/extension-system/external-iframe/externalContributions";
import { watchData } from "@/extension-system/external-iframe/models";
import { loadApps } from "@/extension-system/internal/loadApps";
import { INTERNAL_APPS } from "@/extensions";
import { registerAppExtensions } from "@/extensions/builtin/apps";
import { registerCopilotExtensions } from "@/extensions/builtin/copilot";
import { registerIframeApps } from "@/extensions/builtin/iframeApps";
import { registerSearchProvider } from "@/extensions/builtin/searchProvider";
import { registerSidebar } from "@/extensions/builtin/sidebar";
import { registerSpaceExtensions } from "@/extensions/builtin/spaces";

/** The extensions compiled in. The server's are ExtensionProvider's. */
export function loadExtensions() {
  const teardown = [
    registerClosures(coreClosures),
    watchData(),
    watchContributions(),
    watchChrome(),
    loadApps(INTERNAL_APPS),
    registerAppExtensions(),
    registerCopilotExtensions(),
    registerSearchProvider(),
    registerSidebar(),
    registerSpaceExtensions(),
    registerIframeApps(),
  ];

  return () => {
    for (const dispose of teardown.reverse()) dispose();
  };
}
