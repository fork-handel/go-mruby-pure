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
  const res = await fetch(`${base}/${path}`, { ...init, headers });
  if (!res.ok) throw new Error(`${res.status} ${base}/${path}`);
  return res;
}

export const mapsGet = <T>(path: string) =>
  mapsRequest(path).then((r) => r.json() as Promise<T>);
