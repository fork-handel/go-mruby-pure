import { registerClosures, coreClosures } from "@plaatfm/extension-system/external-apps/closures";
import { watchChrome } from "@plaatfm/extension-system/external-apps/chrome";
import { watchContributions } from "@plaatfm/extension-system/external-apps/externalContributions";
import { watchData } from "@plaatfm/extension-system/external-apps/models";
import { registerExtension } from "@plaatfm/extension-system/extension-types";
import { registerPreviewHandler } from "@plaatfm/extension-system/previewHandlers";
import type { AppConfig } from "@/store/apps_store";
import { registerApp } from "@/store/apps_store";
import type { AppDefinition } from "@plaatfm/extension-system/internal/app";
import { INTERNAL_APPS } from "@/extensions/index";
import { registerAccountExtensions } from "@/extensions/account";
import { registerAdminSettingsExtensions } from "@/extensions/adminSettings";
import { registerAppExtensions } from "@/extensions/apps";
import { registerCastExtensions } from "@/extensions/cast";
import { registerCopilotExtensions } from "@/extensions/copilot";
import { registerFilesExtensions } from "@/extensions/files";
import { registerOfficeExtensions } from "@/extensions/office";
import { registerSearchProvider } from "@/extensions/searchProvider";
import { registerSidebar } from "@/extensions/sidebar";
import { registerSpaceExtensions } from "@/extensions/spaces";
import { registerBusHandlers } from "@/extensions/busHandlers";

/**
 * Runs each app's `setup()` and registers everything it declares. Upstream's
 * bootstrap does the same per application, keyed by the name config.json lists
 * it under -- which is why the key, not the manifest, decides whose config an
 * app receives. This iteration is the application's job: the extension-system
 * package provides the primitives (registerExtension, registerApp via the
 * apps store, registerPreviewHandler), the app iterates its own configuration
 * directory (src/extensions/*.ts) and drives them.
 */
function loadApps(
  apps: Record<string, AppDefinition>,
  config: Record<string, AppConfig> = {},
) {
  const teardown: (() => void)[] = [];
  const pending: NonNullable<ReturnType<AppDefinition["setup"]>["initialize"]>[] = [];

  for (const [appId, app] of Object.entries(apps)) {
    const manifest = app.setup({ applicationConfig: config[appId] ?? {} });

    registerApp({ id: appId, ...manifest.appInfo });
    if (manifest.previewHandler) registerPreviewHandler(appId, manifest.previewHandler);
    if (manifest.extensions?.length) teardown.push(registerExtension(...manifest.extensions));
    if (manifest.initialize) pending.push(manifest.initialize);
  }

  // Every app is registered before any `initialize` runs: the files app's
  // + New menu derives from other apps' file-type claims, so running it
  // inline would miss every app loaded after it.
  for (const initialize of pending) {
    const dispose = initialize();
    if (dispose) teardown.push(dispose);
  }

  return () => {
    for (const fn of teardown.reverse()) fn();
  };
}

/**
 * The application's extension loading: every configuration in this
 * directory (src/extensions/*.ts), iterated here at boot. External
 * (server-delivered) apps are loaded separately by ExtensionProvider
 * via loadRegularApps, passed in from the app root.
 */
export function loadExtensions() {
  const teardown = [
    registerBusHandlers(),
    registerClosures(coreClosures),
    watchData(),
    watchContributions(),
    watchChrome(),
    loadApps(INTERNAL_APPS),
    registerAccountExtensions(),
    registerAdminSettingsExtensions(),
    registerFilesExtensions(),
    registerOfficeExtensions(),
    registerAppExtensions(),
    registerCastExtensions(),
    registerCopilotExtensions(),
    registerSearchProvider(),
    registerSidebar(),
    registerSpaceExtensions(),
  ];

  return () => {
    for (const dispose of teardown.reverse()) dispose();
  };
}
