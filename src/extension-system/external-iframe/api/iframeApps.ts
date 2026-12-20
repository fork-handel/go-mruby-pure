import NetworkManager from "@/managers/network_manager";
import type {ApplicationInformation} from '@/store/apps_store';
import type {IframeApp} from '@/store/iframe_apps_store';

/** opencloud-api-next's own list, behind OpenCloud's proxy like the rest of it. */
export async function getIframeApps(serverUrl: string): Promise<IframeApp[]> {
  const client = NetworkManager.getClient(serverUrl);
  const data = await client.get<{ apps?: IframeApp[] }>(`${client.getBaseUrl()}/api/apps`);
  return data.apps ?? [];
}

/**
 * An app's manifest: the same declarations an internal app returns.
 *
 * Deliberately a bare fetch rather than `json()`: that sends an Authorization
 * header, which makes this a preflighted request, and the OPTIONS carries no
 * credentials -- so the app's token middleware refuses it and the browser
 * reports CORS. The config is public layout with no user data in it, so it
 * needs no header and no preflight.
 */
export async function getIframeAppConfig(app: IframeApp, serverUrl: string) {
  if (!app.config) return undefined;
  const base = NetworkManager.getClient(serverUrl).getBaseUrl().replace(/\/+$/, "");
  const url = app.config.startsWith("http") ? app.config : `${base}${app.config}`;

  const response = await fetch(url, { headers: { accept: "application/json" } });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return (await response.json()) as { appInfo?: ApplicationInformation; extensions?: unknown[] };
}
