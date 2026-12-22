/**
 * Local types for the App Store port, mirroring
 * web-app-app-store/src/types.ts (zod schemas, flattened to plain types).
 *
 * The web app resolves these from an app-store repository index (a JSON feed
 * of RawApp entries), not from the Graph Applications API — `App.id` here is
 * an app-store catalog id, unrelated to graphApplications.ts's `Application`.
 */

export type AppBadgeColor = 'primary' | 'success' | 'danger';

export type AppBadge = {
    label: string;
    color?: AppBadgeColor;
};

export type AppAuthor = {
    name: string;
    email?: string;
    url?: string;
};

export type AppImage = {
    url: string;
    caption?: string;
};

export type AppResource = {
    url: string;
    label: string;
    icon?: string;
};

export type AppVersion = {
    version: string;
    minOpenCloud?: string;
    url: string;
    filename?: string;
};

export type AppStoreRepository = {
    name: string;
    url: string;
};

/** Versions are expected to be sorted from newest to oldest, as in the web app. */
export type App = {
    id: string;
    name: string;
    subtitle: string;
    badge?: AppBadge;
    description?: string;
    license: string;
    versions: AppVersion[];
    authors: AppAuthor[];
    tags: string[];
    coverImage?: AppImage;
    screenshots: AppImage[];
    resources: AppResource[];
    repository: AppStoreRepository;
    mostRecentVersion: AppVersion;
};
