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
  let response: any;
  if (typeof (client as any).request === 'function') {
    response = await (client as any).request(`/${path}`, method, {headers, body: init.body as any});
  } else {
    const m = method.toLowerCase();
    const fn = (client as any)[m];
    response = typeof fn === 'function'
      ? await fn(`/${path}`, {headers, body: init.body as any})
      : await new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open(method, `${base}/${path}`);
          for (const [k,v] of Object.entries(headers)) xhr.setRequestHeader(k, String(v));
          xhr.onload = () => { let data:any=xhr.responseText; try{data=JSON.parse(xhr.responseText);}catch{} resolve({ok:xhr.status>=200&&xhr.status<300, code:xhr.status, data}); };
          xhr.onerror = () => reject(new Error('Network request failed'));
          xhr.send((init.body as any) ?? null);
        });
  }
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
