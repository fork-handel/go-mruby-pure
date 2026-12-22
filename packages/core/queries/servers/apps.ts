import {distinctUntilChanged, map} from 'rxjs/operators';

import {SYSTEM_IDENTIFIERS} from '@plaatfm/core/constants/database';
import {getSystemValue, observeSystemValue} from '@plaatfm/core/queries/servers/system';
import {manifestClaims, officeClaims} from '@plaatfm/core/utils/app_claims';

import type {MimeType} from '@plaatfm/core/lib/external-app/mime_types';
import type {ApplicationFileExtension, ApplicationInformation} from '@plaatfm/extension-system/types';
import type {Database} from '@nozbe/watermelondb';

/** A regular app: one the app provider lists by its `application/vnd.plaat.fm+<id>` mime type. */
export type RegularApp = {
    id: string;
    allow?: string;
    /** Only the retired `/api/apps` list carried these; a regular app now is just its id. */
    url?: string;
    config?: string;
};

/** What the server told us about apps: `/app/list`, and the regular apps that came out of it. */
export type ServerApps = {
    regularApps: RegularApp[];
    manifests: Record<string, {appInfo: ApplicationInformation; contributions?: unknown[]}>;
    mimeTypes: MimeType[];
};

export const EMPTY_SERVER_APPS: ServerApps = {regularApps: [], manifests: {}, mimeTypes: []};

export const getServerApps = async (database: Database) =>
    (await getSystemValue<ServerApps>(database, SYSTEM_IDENTIFIERS.APPS)) ?? EMPTY_SERVER_APPS;

export const observeServerApps = (database: Database) =>
    observeSystemValue<ServerApps>(database, SYSTEM_IDENTIFIERS.APPS).pipe(map((value) => value ?? EMPTY_SERVER_APPS));

let internalClaimsProvider: () => ApplicationFileExtension[] = () => [];

/**
 * The app registers the claims it declares in code (its internal apps), which
 * core cannot import: they pull in every app's components and the native runtime.
 */
export const registerInternalClaims = (provider: () => ApplicationFileExtension[]) => {
    internalClaimsProvider = provider;
};

/**
 * Every file type some app claims: what the server told us, then those declared in code. The built-in
 * apps are the lowest priority, so they come last: the default app is the first claim after
 * `hasPriority`, and a deployed app that claims a type is the one meant to open it.
 */
export const fileClaims = (apps: ServerApps): ApplicationFileExtension[] => [
    ...manifestClaims(apps.manifests),
    ...officeClaims(apps.mimeTypes),
    ...internalClaimsProvider(),
];

export const getFileClaims = async (database: Database) => fileClaims(await getServerApps(database));

export const observeFileClaims = (database: Database) =>
    observeServerApps(database).pipe(distinctUntilChanged(), map(fileClaims));
