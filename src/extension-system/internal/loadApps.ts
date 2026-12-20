import type {AppConfig} from '@/store/apps_store';
import {registerApp} from '@/store/apps_store';
import type { AppDefinition } from "@/extension-system/internal/app";
import { registerExtension } from "@/extension-system/extension-types";

/**
 * Runs each app's `setup()` and registers everything it declares. Upstream's
 * bootstrap does the same per application, keyed by the name config.json lists
 * it under -- which is why the key, not the manifest, decides whose config an
 * app receives.
 */
export function loadApps(
  apps: Record<string, AppDefinition>,
  config: Record<string, AppConfig> = {},
) {
  const teardown: (() => void)[] = [];
  const pending: NonNullable<ReturnType<AppDefinition["setup"]>["initialize"]>[] = [];

  for (const [appId, app] of Object.entries(apps)) {
    const manifest = app.setup({ applicationConfig: config[appId] ?? {} });

    registerApp({ id: appId, ...manifest.appInfo });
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
