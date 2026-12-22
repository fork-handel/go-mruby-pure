import { registerClosures, coreClosures } from "@/lib/external-app/closures";
import { watchChrome } from "@/lib/external-app/chrome";
import { watchContributions } from "@/components/external-app/externalContributions";
import { watchData } from "@/lib/external-app/models";
import { registerExtension } from "@plaatfm/extension-system/extension-types";
import { registerPreviewHandler } from "@plaatfm/extension-system/previewHandlers";
import type { AppManifest } from "@plaatfm/extension-system/internal/app";
import { internalManifests } from "@/extensions/claims";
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

/**
 * Runs each app's `setup()` and registers everything it declares. Upstream's
 * bootstrap does the same per application, keyed by the name config.json lists
 * it under -- which is why the key, not the manifest, decides whose config an
 * app receives. This iteration is the application's job: the extension-system
 * package provides the primitives (registerExtension,
 * registerPreviewHandler), the app iterates its own configuration
 * directory (src/extensions/*.ts) and drives them.
 */
function loadApps(manifests: Record<string, AppManifest>) {
  const teardown: (() => void)[] = [];
  const pending: NonNullable<AppManifest["initialize"]>[] = [];

  for (const [appId, manifest] of Object.entries(manifests)) {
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
 * (server-delivered) apps are loaded by fetchAppEntryData
 * (commands/remote/entry.ts) via loadApps.
 */
export function loadExtensions() {
  const teardown = [
    registerClosures(coreClosures),
    watchData(),
    watchContributions(),
    watchChrome(),
    loadApps(internalManifests()),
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
