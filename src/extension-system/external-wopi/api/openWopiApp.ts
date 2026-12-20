import NetworkManager from "@/managers/network_manager";

/**
 * The app-provider's `/app/open` — what web-pkg's `useAppFileHandling` calls
 * to turn a file id plus a provider name (`/app/list`'s `app_providers[].name`,
 * e.g. "Office" for Collabora) into a WOPI session.
 *
 * `method` decides how the url is loaded: GET means it already carries
 * `WOPISrc` and `access_token`, POST means the parameters have to be posted to
 * it from a form whose target is the frame.
 */
export type OpenedInApp = {
  app_url: string;
  method?: "GET" | "POST";
  form_parameters?: Record<string, string>;
  headers?: Record<string, string>;
};

/** Omitted `view_mode` lets the server pick one from the file's permissions. */
export type ViewMode = "write" | "read" | "view";

export function openInApp(serverUrl: string, fileId: string, appName: string, viewMode?: ViewMode) {
  const client = NetworkManager.getClient(serverUrl);
  const params = new URLSearchParams({ file_id: fileId, app_name: appName });
  if (viewMode) params.set("view_mode", viewMode);
  return client.post<OpenedInApp>(`${client.getBaseUrl()}/app/open?${params}`);
}
