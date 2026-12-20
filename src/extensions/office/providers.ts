import {
  appNames,
  getMimeTypes,
  mimeTypesForApp,
} from "@/extension-system/external-wopi/api/appProvider";
import {setAppExtensions, type ApplicationFileExtension} from '@/store/apps_store';
import { registerUploadMenu } from "@/extensions/files";
import DatabaseManager from "@/database/manager";

export const OFFICE_APP_ID = "office";

/**
 * The claims `/app/list` reports, as the office app's own. A server without
 * the app-provider answers 404, which is not an error -- there simply are no
 * external editors.
 */
export async function loadProviders(serverUrl?: string) {
  const resolvedServerUrl = serverUrl ?? (await DatabaseManager.getActiveServerUrl());
  const mimeTypes = resolvedServerUrl
    ? await getMimeTypes(resolvedServerUrl).catch(() => [])
    : [];
  const claims: ApplicationFileExtension[] = [];

  for (const appName of appNames(mimeTypes)) {
    for (const mimeType of mimeTypesForApp(mimeTypes, appName)) {
      const provider = mimeType.app_providers.find((p) => p.name === appName)!;
      claims.push({
        extension: mimeType.ext,
        label: () => provider.name,
        icon: provider.icon,
        name: provider.name,
        mimeType: mimeType.mime_type,
        secureView: provider.secure_view,
        // The provider's own name is its route: src/extensions/office/routes/
        // <name>. A provider with no route file there cannot be opened.
        routeName: appName,
        hasPriority: mimeType.default_application === provider.name,
        ...(mimeType.allow_creation && {
          newFileMenu: { menuTitle: () => mimeType.name ?? mimeType.ext ?? appName },
        }),
      });
    }
  }

  setAppExtensions(OFFICE_APP_ID, claims);

  // The + New entries derive from these claims, and the menu's extensions were
  // registered before this resolved.
  registerUploadMenu();
  return mimeTypes;
}
