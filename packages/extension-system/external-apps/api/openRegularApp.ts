import NetworkManager from "@/managers/network_manager";

export type OpenedApp = {
  app_url: string;
  access_token: string;
  /** Unix milliseconds, from the reva token the app token carries. */
  access_token_ttl: number;
};

/**
 * Opening an regular app, the way OpenCloud's /app/open opens Collabora:
 * nothing authenticates in front of the apps, so the token comes back here and
 * goes on the iframe's url, and the app takes it from there.
 */
export function openRegularApp(serverUrl: string, id: string) {
  const client = NetworkManager.getClient(serverUrl);
  return client.post<OpenedApp>(`${client.getBaseUrl()}/api/apps/${encodeURIComponent(id)}/open`);
}
