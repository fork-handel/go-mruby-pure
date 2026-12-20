import NetworkManager from "@/managers/network_manager";

/**
 * The app-provider's `/app/launch` (and `/app/open`) endpoint — what web-pkg's
 * `useAppFileHandling` calls to turn an app name plus an optional file id into
 * a WOPI/app session.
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

export function openInApp(serverUrl: string, appName: string, fileId?: string, viewMode?: ViewMode) {
  const client = NetworkManager.getClient(serverUrl);
  const params = new URLSearchParams({ app_name: appName });
  if (fileId) params.set("file_id", fileId);
  if (viewMode) params.set("view_mode", viewMode);
  return client.post<OpenedInApp>(`${client.getBaseUrl()}/app/launch?${params}`);
}
