import DatabaseManager from "@plaatfm/core/database/manager";
import { GROUPWARE_PATH, GROUPWARE_URL } from "@plaatfm/core/constants";
import { getBaseUrl, getRequestHeaders } from "@plaatfm/core/client/useWebdavSource";
import { getOrCreateAPIClient } from "@plaatfm/core/client/network_client";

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
  const { client } = await getOrCreateAPIClient(base);
  const method = (init.method || "GET").toUpperCase();
  const response = await (client as any).request(`/${path}`, method, {
    headers,
    body: init.body as any,
  });
  if (!response.ok) throw new Error(`${response.code} ${base}/${path}`);
  return {
    ok: response.ok,
    status: response.code,
    data: response.data,
    json: async () => response.data,
    text: async () => (typeof response.data === "string" ? response.data : JSON.stringify(response.data)),
  };
}

export const mapsGet = <T>(path: string) =>
  mapsRequest(path).then((r) => r.json() as Promise<T>);
