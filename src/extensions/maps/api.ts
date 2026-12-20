import { mapsGet, mapsRequest } from "@/extensions/maps/client";

export type MapStyleSpec = Record<string, unknown>;

export type MapOptionsValues = Record<string, unknown> & {
  isCreatable: boolean;
  isDeletable: boolean;
  isReadable: boolean;
  isUpdateable: boolean;
  isShareable: boolean;
  isAdmin?: boolean;
};

export type MyMap = {
  id: string;
  name: string;
  color: string | null;
  path: string;
  isShareable: boolean;
  isDeletable: boolean;
  isCreatable: boolean;
  isUpdateable: boolean;
  isReadable: boolean;
  fileInfo: unknown;
};

export type MapPhotoJobStatus = {
  addJobsRunning: boolean;
  addJobsRemainingForUser: number;
  recentlyAdded: number;
  updateJobsRunning: boolean;
  updateJobsRemainingForUser: number;
  recentlyUpdated: number;
};

export type MapPhoto = {
  fileId: string;
  fileid: string;
  lat: number;
  lng: number;
  dateTaken: number;
  basename: string;
  filename: string;
  etag: string;
  type: "file";
  mime: string;
  lastmod: number;
  size: number;
  path: string;
  isReadable: boolean;
  isUpdateable: boolean;
  isShareable: boolean;
  isDeletable: boolean;
  hasPreview: boolean;
  trackOrDeviceId?: string;
};

export type MapTrackContent = { metadata: string; content: string };

export type MapTrack = {
  id: number;
  file_id: string;
  color: string | null;
  metadata: string | null;
  etag: string;
  path: string;
  isShareable: boolean;
  isDeletable: boolean;
  isUpdateable: boolean;
  isReadable: boolean;
  mtime: number;
  file_name: string;
  file_path: string;
  hideDownload?: boolean;
};

export type GeocodeHit = Record<string, unknown>;

export type MapApiToken = { id: number; name: string; created_at: number };

export type MapDevicePoint = {
  id: number;
  lat: number;
  lng: number;
  timestamp: number;
  altitude: number | null;
  accuracy: number | null;
  battery: number | null;
};

export type MapDevice = {
  id: number;
  user_agent: string;
  name: string | null;
  color: string | null;
  isShareable: boolean;
  isDeleteable: boolean;
  isUpdateable: boolean;
  isReadable: boolean;
  shares: MapDeviceShare[];
  tokens?: string[];
};

export type MapDeviceShare = {
  id: number;
  deviceId: number;
  timestampFrom: number;
  timestampTo: number;
  token: string;
};

export type MapContactSearchRow = {
  FN: string;
  URI: string;
  UID: string;
  BOOKID?: string;
  BOOKURI?: string;
  READONLY: boolean;
  HAS_PHOTO: boolean;
  HAS_PHOTO2: boolean;
};

export type MapContactRow = {
  FN: string;
  UID?: string;
  URI?: string;
  URL?: string;
  ADR: string;
  ADRTYPE: string | string[];
  GEO: string;
  GROUPS: string;
  HAS_PHOTO: boolean;
  BOOKID?: string;
  BOOKURI?: string;
  FILEID?: string;
  PHOTO?: string;
  isDeletable: boolean;
  isUpdateable: boolean;
  isShareable?: boolean;
};

export type FavoriteShare = {
  id: number;
  owner?: string;
  category: string;
  token: string;
  allowEdits?: boolean;
};

export type MapFavorite = {
  id: number | string;
  name: string | null;
  category: string | null;
  comment: string | null;
  lat: number;
  lng: number;
  date_created: number | string | null;
  date_modified: number | string | null;
  extensions?: Record<string, unknown> | string | null;
  isDeletable: boolean;
  isUpdateable: boolean;
  isShareable: boolean;
  [key: string]: unknown;
};

function qs(params: Record<string, unknown>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    if (Array.isArray(v)) v.forEach((item) => p.append(`${k}[]`, String(item)));
    else p.set(k, String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : "";
}

function jsonRequest(path: string, method: string, body?: unknown) {
  return mapsRequest(path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function mapsPath(path: string, token?: string) {
  return token ? `s/${encodeURIComponent(token)}/${path}` : path;
}


export function getFavorites(myMapId?: string, token?: string) {
  return mapsGet<MapFavorite[]>(
    `maps/${mapsPath("favorites", token)}${token ? "" : qs({ myMapId })}`,
  );
}

export function addFavorite(
  favorite: { name: string; lat: number; lng: number; category?: string; comment?: string; extensions?: unknown },
  myMapId?: string,
  token?: string,
) {
  return jsonRequest(
    `maps/${mapsPath("favorite", token)}`,
    "POST",
    token ? favorite : { ...favorite, myMapId },
  ).then((r) => r.json() as Promise<MapFavorite>);
}

export function addFavorites(
  favorites: Array<{ name: string; lat: number; lng: number; category?: string; comment?: string; extensions?: unknown }>,
  myMapId?: string,
  token?: string,
) {
  return jsonRequest(
    `maps/${mapsPath("favorites", token)}`,
    "POST",
    token ? { favorites } : { favorites, myMapId },
  ).then((r) => r.json() as Promise<MapFavorite[]>);
}

export function updateFavorite(
  id: number | string,
  patch: { name?: string; category?: string; comment?: string; lat?: number; lng?: number; extensions?: unknown },
  myMapId?: string,
  token?: string,
) {
  return jsonRequest(
    `maps/${mapsPath(`favorites/${id}`, token)}`,
    "PUT",
    token ? patch : { ...patch, myMapId },
  ).then((r) => r.json() as Promise<MapFavorite>);
}

export function deleteFavorite(id: number | string, myMapId?: string, token?: string) {
  return mapsRequest(
    `maps/${mapsPath(`favorites/${id}`, token)}${token ? "" : qs({ myMapId })}`,
    { method: "DELETE" },
  );
}

export function deleteFavorites(ids: Array<number | string>, myMapId?: string, token?: string) {
  return mapsRequest(
    `maps/${mapsPath("favorites", token)}${qs({ ids, myMapId: token ? undefined : myMapId })}`,
    { method: "DELETE" },
  );
}


export function renameFavoriteCategory(
  categories: string[],
  newName: string,
  myMapId?: string,
  token?: string,
) {
  return jsonRequest(
    `maps/${mapsPath("favorites-category", token)}`,
    "PUT",
    { categories, newName, myMapId },
  );
}

export function getSharedFavoriteCategories(myMapId?: string, token?: string) {
  return mapsGet<FavoriteShare[]>(
    `maps/${mapsPath("favorites-category/shared", token)}${token ? "" : qs({ myMapId })}`,
  );
}

export function shareFavoriteCategory(category: string) {
  return mapsRequest(`maps/favorites-category/${encodeURIComponent(category)}/share`, {
    method: "POST",
  }).then((r) => r.json() as Promise<FavoriteShare>);
}

export function unshareFavoriteCategory(category: string) {
  return mapsRequest(`maps/favorites-category/${encodeURIComponent(category)}/un-share`, {
    method: "POST",
  }).then((r) => r.json() as Promise<{ did_exist: boolean }>);
}

export function addFavoriteCategoryToMap(category: string, targetMapId: string, myMapId?: string) {
  return jsonRequest(
    `maps/favorites-category/${encodeURIComponent(category)}/add-to-map/${targetMapId}`,
    "PUT",
    { myMapId },
  );
}

export function deleteFavoriteCategoryFromMap(category: string, myMapId: string) {
  return mapsRequest(
    `maps/favorites-category/${encodeURIComponent(category)}${qs({ myMapId })}`,
    { method: "DELETE" },
  );
}

export function exportFavorites(categoryList: string[], begin?: number, end?: number, myMapId?: string) {
  return jsonRequest("maps/export/favorites", "POST", { categoryList, begin, end, myMapId }).then(
    (r) => r.json() as Promise<string>,
  );
}

export function importFavorites(path: string, myMapId?: string) {
  return jsonRequest("maps/import/favorites", "POST", { path, myMapId }).then(
    (r) => r.json() as Promise<{ nbImported: number; linesFound: number }>,
  );
}


export function getMapContacts(myMapId?: string, token?: string) {
  return mapsGet<MapContactRow[]>(
    `maps/${mapsPath("contacts", token)}${token ? "" : qs({ myMapId })}`,
  );
}


export function searchMapContacts(query = "") {
  return mapsGet<MapContactSearchRow[]>(`maps/contacts-search${qs({ query })}`);
}

export function addContactToMap(book: string, uri: string, myMapId: string) {
  return jsonRequest(`maps/contacts/${book}/${encodeURIComponent(uri)}/add-to-map`, "PUT", {
    myMapId,
  }).then((r) => r.text());
}

export function placeContact(
  book: string,
  uri: string,
  fields: {
    lat?: number;
    lng?: number;
    address_string?: string;
    attraction?: string;
    house_number?: string;
    road?: string;
    postcode?: string;
    city?: string;
    state?: string;
    country?: string;
    type?: string;
    fileId?: string;
  },
  myMapId?: string,
) {
  return jsonRequest(`maps/contacts/${book}/${encodeURIComponent(uri)}`, "PUT", {
    ...fields,
    myMapId,
  }).then((r) => r.text());
}

export function deleteContactAddress(
  book: string,
  uri: string,
  opts: { adr?: string; geo?: string } = {},
) {
  return mapsRequest(
    `maps/contacts/${book}/${encodeURIComponent(uri)}${qs(opts)}`,
    { method: "DELETE" },
  ).then((r) => r.text());
}




export function getDevices(myMapId?: string, tokens?: string[]) {
  return mapsGet<MapDevice[]>(`maps/devices${qs({ myMapId, tokens })}`);
}

export function getDevicesByToken(tokens: string[]) {
  return mapsGet<MapDevice[]>(`maps/devices/by-token${qs({ tokens })}`);
}

export function getDeviceShares(myMapId: string) {
  return mapsGet<MapDeviceShare[]>(`maps/devices/s${qs({ myMapId })}`);
}

export function deleteDeviceShare(token: string) {
  return mapsRequest(`maps/devices/s/${token}`, { method: "DELETE" }).then(
    (r) => r.json() as Promise<boolean>,
  );
}

export function addDeviceShareToMap(token: string, targetMapId: string) {
  return mapsRequest(`maps/devices/s/${token}/map-link/${targetMapId}`, {
    method: "POST",
  }).then((r) => r.text());
}

export function removeDeviceShareFromMap(token: string, targetMapId: string) {
  return mapsRequest(`maps/devices/s/${token}/map-link/${targetMapId}`, {
    method: "DELETE",
  }).then((r) => r.text());
}

export function exportDevices(deviceIdList: number[], all = false, begin?: number, end?: number) {
  return jsonRequest("maps/export/devices", "POST", { deviceIdList, all, begin, end }).then(
    (r) => r.json() as Promise<string>,
  );
}

export function importDevices(path: string) {
  return jsonRequest("maps/import/devices", "POST", { path }).then((r) => r.json() as Promise<number>);
}

export function getDevicePoints(
  id: number,
  opts: { tokens?: string[]; pruneBefore?: number; limit?: number; offset?: number } = {},
) {
  return mapsGet<MapDevicePoint[]>(`maps/devices/${id}${qs(opts)}`);
}

export function addDevicePoint(point: {
  lat: number;
  lng: number;
  user_agent?: string;
  timestamp?: number;
  altitude?: number;
  accuracy?: number;
  battery?: number;
  myMapId?: string;
}) {
  return jsonRequest("maps/devices", "POST", point).then(
    (r) => r.json() as Promise<{ deviceId: number; pointId: number }>,
  );
}

export function updateDevice(id: number, patch: { color?: string; name?: string }) {
  return jsonRequest(`maps/devices/${id}`, "PUT", patch).then(
    (r) => r.json() as Promise<Pick<MapDevice, "id" | "user_agent" | "name" | "color">>,
  );
}

export function deleteDevice(id: number) {
  return mapsRequest(`maps/devices/${id}`, { method: "DELETE" }).then((r) => r.text());
}

export function shareDevice(id: number, timestampFrom: number, timestampTo: number) {
  return jsonRequest(`maps/devices/${id}/share`, "POST", { timestampFrom, timestampTo }).then(
    (r) => r.json() as Promise<MapDeviceShare>,
  );
}

export function getApiFavorites(pruneBefore?: number) {
  return mapsGet<MapFavorite[]>(`maps/api/1.0/favorites${qs({ pruneBefore })}`);
}

export function createApiFavorite(favorite: { name: string; lat: number; lng: number; category?: string; comment?: string; extensions?: unknown }) {
  return jsonRequest("maps/api/1.0/favorites", "POST", favorite).then(
    (r) => r.json() as Promise<MapFavorite>,
  );
}

export function updateApiFavorite(id: number, patch: Partial<Pick<MapFavorite, "name" | "category" | "comment" | "lat" | "lng" | "extensions">>) {
  return jsonRequest(`maps/api/1.0/favorites/${id}`, "PUT", patch).then(
    (r) => r.json() as Promise<MapFavorite>,
  );
}

export function deleteApiFavorite(id: number) {
  return mapsRequest(`maps/api/1.0/favorites/${id}`, { method: "DELETE" }).then((r) => r.text());
}

export function getApiDevices() {
  return mapsGet<MapDevice[]>("maps/api/1.0/devices");
}

export function getApiDevicePoints(id: number, pruneBefore?: number) {
  return mapsGet<MapDevicePoint[]>(`maps/api/1.0/devices/${id}${qs({ pruneBefore })}`);
}

export function postApiDevicePoint(point: { lat: number; lng: number; user_agent?: string; timestamp?: number; altitude?: number; accuracy?: number; battery?: number }) {
  return jsonRequest("maps/api/1.0/devices", "POST", point).then(
    (r) => r.json() as Promise<{ deviceId: number; pointId: number }>,
  );
}

export function updateApiDevice(id: number, color: string) {
  return jsonRequest(`maps/api/1.0/devices/${id}`, "PUT", { color }).then(
    (r) => r.json() as Promise<Pick<MapDevice, "id" | "user_agent" | "name" | "color">>,
  );
}

export function deleteApiDevice(id: number) {
  return mapsRequest(`maps/api/1.0/devices/${id}`, { method: "DELETE" }).then((r) => r.text());
}

export function getPublicTokenFavorites(token: string) {
  return mapsGet<{ share: FavoriteShare; favorites: MapFavorite[] }>(
    `maps/api/1.0/public/${token}/favorites`,
  );
}


export function getApiTokens() {
  return mapsGet<MapApiToken[]>("maps/api-tokens");
}

export function createApiToken(name: string) {
  return jsonRequest("maps/api-tokens", "POST", { name }).then(
    (r) => r.json() as Promise<MapApiToken & { token: string }>,
  );
}

export function deleteApiToken(id: number) {
  return mapsRequest(`maps/api-tokens/${id}`, { method: "DELETE" });
}


export function searchAddress(
  query: string,
  opts: { limit?: number; viewbox?: string; bounded?: boolean } = {},
) {
  return mapsGet<GeocodeHit[]>(`maps/geocode/search${qs({ q: query, ...opts })}`);
}

export function reverseGeocode(lat: number, lon: number) {
  return mapsGet<GeocodeHit>(`maps/geocode/reverse${qs({ lat, lon })}`);
}

export function getRoute(profile: string, coords: string, extraQuery = "") {
  return mapsGet<Record<string, unknown>>(
    `maps/route/${profile}/${coords}${extraQuery ? `?${extraQuery}` : ""}`,
  );
}


export function exportRoute(
  route: { type: string; coords: Array<[number, number]>; name: string },
  myMapId?: string,
) {
  return jsonRequest("maps/exportRoute", "POST", { ...route, myMapId }).then(
    (r) => r.json() as Promise<MapTrack>,
  );
}

export function getTracks(myMapId?: string, token?: string) {
  return mapsGet<MapTrack[]>(
    `maps/${mapsPath("tracks", token)}${token ? "" : qs({ myMapId })}`,
  );
}


export function getTrackContent(
  id: string | number,
  opts: { myMapId?: string; isFileId?: boolean; token?: string } = {},
) {
  const { myMapId, isFileId, token } = opts;
  const path = isFileId ? `tracks/file/${id}` : `tracks/${id}`;
  return mapsGet<MapTrackContent>(
    `maps/${mapsPath(path, token)}${token ? "" : qs({ myMapId })}`,
  );
}

export function updateTrack(
  id: number,
  patch: { color?: string; metadata?: string; etag?: string },
  token?: string,
) {
  return jsonRequest(`maps/${mapsPath(`tracks/${id}`, token)}`, "PUT", patch).then((r) => r.text());
}

export function indexTrack(path: string) {
  return jsonRequest("maps/tracks/index", "POST", { path }).then((r) => r.json() as Promise<MapTrack>);
}


export function getPhotos(
  myMapId?: string,
  token?: string,
  opts: { respectNoMediaAndNoimage?: boolean; hideImagesOnCustomMaps?: boolean; hideImagesInMapsFolder?: boolean } = {},
) {
  return mapsGet<MapPhoto[]>(
    `maps/${mapsPath("photos", token)}${qs({ myMapId: token ? undefined : myMapId, ...opts })}`,
  );
}

export function getPhotoSuggestions(
  myMapId?: string,
  token?: string,
  opts: { timezone?: string; limit?: number; offset?: number } = {},
) {
  return mapsGet<Record<string, MapPhoto[]>>(
    `maps/${mapsPath("photos/nonlocalized", token)}${qs({ myMapId: token ? undefined : myMapId, ...opts })}`,
  );
}

export function placePhotos(
  paths: string[],
  lats: number[],
  lngs: number[],
  opts: { directory?: boolean; relative?: boolean; myMapId?: string } = {},
) {
  return jsonRequest("maps/photos", "POST", { paths, lats, lngs, ...opts }).then(
    (r) => r.json() as Promise<Array<{ path: string; lat: number | null; lng: number | null; oldLat: number | null; oldLng: number | null }>>,
  );
}

export function resetPhotosCoords(paths: string[], myMapId?: string) {
  return mapsRequest(`maps/photos${qs({ paths, myMapId })}`, { method: "DELETE" }).then(
    (r) => r.json() as Promise<Array<{ path: string; lat: null; lng: null }>>,
  );
}

export function clearPhotoCache(token?: string) {
  return mapsGet<string>(`maps/${mapsPath("photos/clearCache", token)}`);
}


export function getPhotoBackgroundJobStatus() {
  return mapsGet<MapPhotoJobStatus>("maps/photos/backgroundJobStatus");
}


export function getMyMaps() {
  return mapsGet<MyMap[]>("maps/maps");
}

export function getMyMap(id: string) {
  return mapsGet<MyMap>(`maps/maps/${id}`);
}

export function createMyMap(newName?: string) {
  return jsonRequest("maps/maps", "POST", { values: { newName } }).then(
    (r) => r.json() as Promise<MyMap>,
  );
}

export function updateMyMap(id: string, values: Record<string, unknown>) {
  return jsonRequest(`maps/maps/${id}`, "PUT", { values }).then(
    (r) => r.json() as Promise<Record<string, unknown>>,
  );
}

export function deleteMyMap(id: string) {
  return mapsRequest(`maps/maps/${id}`, { method: "DELETE" }).then(
    (r) => r.json() as Promise<number>,
  );
}


export function getOptionsValues(myMapId?: string, token?: string) {
  return mapsGet<{ values: MapOptionsValues }>(
    `maps/${mapsPath("getOptionsValues", token)}${token ? "" : qs({ myMapId })}`,
  ).then((r) => r.values);
}

export function saveOptionValue(options: Record<string, unknown>, myMapId?: string, token?: string) {
  return jsonRequest(`maps/${mapsPath("saveOptionValue", token)}`, "POST", { options, myMapId }).then(
    (r) => r.json() as Promise<{ done: number }>,
  );
}

export function getRoutingSettings() {
  return mapsGet<Record<string, string>>("maps/admin/routing-settings");
}

export function setRoutingSettings(values: Record<string, string>) {
  return jsonRequest("maps/setRoutingSettings", "POST", { values }).then((r) => r.text());
}


export function getTrafficStyle(token?: string) {
  return mapsGet<MapStyleSpec>(`maps/${mapsPath("style/traffic", token)}`);
}
