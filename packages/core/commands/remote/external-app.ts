import NetworkManager from "@plaatfm/core/managers/network_manager";
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logDebug} from '@plaatfm/core/utils/log';

import {storeApps} from '@plaatfm/core/commands/local/app';
import type {RegularApp, ServerApps} from '@plaatfm/core/queries/servers/apps';
import type {MimeType} from '@plaatfm/core/lib/external-app/mime_types';
import type {ApplicationInformation} from '@plaatfm/extension-system/types';

/**
 * What `/app/launch` answers: the app's url and the token form to post to it.
 * `access_token_ttl` is unix milliseconds, not a duration.
 */
type LaunchedApp = {
  app_url: string;
  form_parameters: {access_token: string; access_token_ttl: string} & Record<string, string>;
};

/** Omitted `view_mode` lets the server pick one from the file's permissions. */
export type ViewMode = "write" | "read" | "view";

/** opencloud-api-next's own list, behind OpenCloud's proxy like the rest of it. */
export const fetchRegularApps = async (serverUrl: string) => {
  try {
    const client = NetworkManager.getClient(serverUrl);
    const data = await client.get<{ apps?: RegularApp[] }>(`${client.getBaseUrl()}/api/apps`);
    return {apps: data.apps ?? []};
  } catch (error) {
    logDebug('error on fetchRegularApps', getFullErrorMessage(error));
    return {error};
  }
};

/**
 * An app's manifest: the same declarations an internal app returns. Public
 * layout with no user data in it, so it is fetched without credentials.
 */
export const fetchRegularAppConfig = async (serverUrl: string, app: RegularApp) => {
  try {
    if (!app.config) throw new Error(`${app.id} has no config`);
    const client = NetworkManager.getClient(serverUrl);
    const base = client.getBaseUrl().replace(/\/+$/, "");
    const url = app.config.startsWith("http") ? app.config : `${base}${app.config}`;
    const config = await client.getPublicJson<{ appInfo?: ApplicationInformation; extensions?: unknown[] }>(url);
    return {config};
  } catch (error) {
    logDebug('error on fetchRegularAppConfig', getFullErrorMessage(error), app.id);
    return {error};
  }
};

/**
 * The app provider's `/app/list`: which external editors exist and what they
 * can open. A server without the app provider answers 404.
 */
export const fetchMimeTypes = async (serverUrl: string) => {
  try {
    const client = NetworkManager.getClient(serverUrl);
    const data = await client.get<{ "mime-types"?: MimeType[] }>(`${client.getBaseUrl()}/app/list`);
    return {mimeTypes: data["mime-types"] ?? []};
  } catch (error) {
    logDebug('error on fetchMimeTypes', getFullErrorMessage(error));
    return {error};
  }
};

const toSession = (launched: LaunchedApp) => ({
  url: launched.app_url,
  formParameters: launched.form_parameters,
  accessToken: launched.form_parameters.access_token,
  expiresAt: Number(launched.form_parameters.access_token_ttl),
});

/** A regular app, launched on its own: `/app/launch` with no file. */
export const openRegularApp = async (serverUrl: string, app: RegularApp) => {
  try {
    const client = NetworkManager.getClient(serverUrl);
    const params = new URLSearchParams({ app_name: app.id });
    const launched = await client.post<LaunchedApp>(`${client.getBaseUrl()}/app/launch?${params}`);
    return {session: toSession(launched)};
  } catch (error) {
    logDebug('error on openRegularApp', getFullErrorMessage(error));
    return {error};
  }
};

/** A file in the app that opens it: `/app/launch` with the file's id. */
export const openExternalPreview = async (serverUrl: string, appName: string, fileId: string, viewMode?: ViewMode) => {
  try {
    const client = NetworkManager.getClient(serverUrl);
    const params = new URLSearchParams({ app_name: appName, file_id: fileId });
    if (viewMode) params.set("view_mode", viewMode);
    const launched = await client.post<LaunchedApp>(`${client.getBaseUrl()}/app/launch?${params}`);
    return {session: toSession(launched)};
  } catch (error) {
    logDebug('error on openExternalPreview', getFullErrorMessage(error));
    return {error};
  }
};

/**
 * Everything that routes an app: the mime types (`/app/list`) and the regular
 * apps with their manifests (`/api/apps`). One manifest failing drops that
 * app, not the list.
 */
export const fetchApps = async (serverUrl: string, fetchOnly = false) => {
  const [mimes, served] = await Promise.all([fetchMimeTypes(serverUrl), fetchRegularApps(serverUrl)]);
  const regularApps = 'error' in served ? [] : (served.apps ?? []);

  const manifests: ServerApps['manifests'] = {};
  const live: RegularApp[] = [];
  await Promise.all(
    regularApps.map(async (app) => {
      const result = await fetchRegularAppConfig(serverUrl, app);
      if ('error' in result || !result.config.appInfo) return;
      manifests[app.id] = {appInfo: result.config.appInfo, contributions: result.config.extensions as unknown[] | undefined};
      live.push(app);
    }),
  );

  const apps: ServerApps = {
    regularApps: regularApps.filter((app) => live.includes(app)),
    manifests,
    mimeTypes: 'mimeTypes' in mimes ? (mimes.mimeTypes ?? []) : [],
  };
  if (!fetchOnly) {
    await storeApps(serverUrl, apps);
  }
  return apps;
};
