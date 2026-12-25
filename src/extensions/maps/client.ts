import NetworkManager from "@plaatfm/core/managers/network_manager";
import DatabaseManager from "@plaatfm/core/database/manager";
import { GROUPWARE_PATH, GROUPWARE_URL } from "@plaatfm/core/constants";
import { getBaseUrl, getRequestHeaders } from "@plaatfm/core/client/useWebdavSource";

/** The maps endpoints live under the same host as the rest of /groupware. */
async function resolveMapsContext() {
  const serverUrl = await DatabaseManager.getActiveServerUrl();
  if (!serverUrl && !GROUPWARE_URL) {
    throw new Error("Maps URL is not configured");
  }
  const base = GROUPWARE_URL
    ? GROUPWARE_URL.replace(/\/+$/, "")
    : `${getBaseUrl(serverUrl!).replace(/\/+$/, "")}${GROUPWARE_PATH}`;
  return { base, serverUrl };
}

export async function mapsRequest(path: string, init: RequestInit = {}) {
  const { base, serverUrl } = await resolveMapsContext();
  const headers = {
    ...(serverUrl ? getRequestHeaders(serverUrl, (init.method || "get").toLowerCase()) : {}),
    ...(init.headers as Record<string, string> | undefined),
  };
  const apiClient: any = await NetworkManager.getApiClient(base);
  const method = (init.method || "GET").toUpperCase();
  const response = await apiClient.request(`/${path}`, method, { headers, body: init.body as any });
  if (!response.ok) throw new Error(`${response.code} ${base}/${path}`);
  return {
    ok: response.ok,
    status: response.code,
    code: response.code,
    headers: response.headers,
    data: response.data,
    json: async () => response.data,
    text: async () => (typeof response.data === "string" ? response.data : JSON.stringify(response.data)),
  };
}

export const mapsGet = <T>(path: string) =>
  mapsRequest(path).then((r) => r.json() as Promise<T>);
