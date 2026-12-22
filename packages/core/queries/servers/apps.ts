import {distinctUntilChanged, map} from 'rxjs/operators';

import {SYSTEM_IDENTIFIERS} from '@plaatfm/core/constants/database';
import {getSystemValue, observeSystemValue} from '@plaatfm/core/queries/servers/system';
import {manifestClaims, officeClaims} from '@plaatfm/core/utils/app_claims';

import type {MimeType} from '@plaatfm/core/lib/external-app/mime_types';
import type {ApplicationFileExtension, ApplicationInformation} from '@plaatfm/extension-system/types';
import type {Database} from '@nozbe/watermelondb';

/** A server-hosted app: where it lives and where its manifest is served. */
export type RegularApp = {
    id: string;
    url: string;
    allow?: string;
    /** Where its manifest is served, fetched at entry so menus exist before the frame opens. */
    config?: string;
};

/** What the server told us about apps: `/api/apps`, each manifest, and `/app/list`. */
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

/** Every file type some app claims: those declared in code plus what the server told us. */
export const fileClaims = (apps: ServerApps): ApplicationFileExtension[] => [
    ...internalClaimsProvider(),
    ...manifestClaims(apps.manifests),
    ...officeClaims(apps.mimeTypes),
];

export const getFileClaims = async (database: Database) => fileClaims(await getServerApps(database));

export const observeFileClaims = (database: Database) =>
    observeServerApps(database).pipe(distinctUntilChanged(), map(fileClaims));
