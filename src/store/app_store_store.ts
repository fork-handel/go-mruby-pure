import {BehaviorSubject} from 'rxjs';
import {z} from 'zod';

import type {App, AppStoreRepository} from '@/components/logged_in/app-store/types';

export type AppStoreState = {
    apps: App[];
    loaded: boolean;
};

/**
 * Ported from web-app-app-store's piniaStores/apps.ts (the `app-store-apps`
 * and `app-store-repositories` stores) -- the data half of the App Store
 * screen; the components under src/components/logged_in/app-store already
 * mirror web-app-app-store's views.
 *
 * A repository is a static JSON index (not an OpenCloud REST endpoint):
 * `{apps: RawApp[]}`, fetched from each configured repository URL and
 * flattened. The schema below is upstream's zod schema, field for field;
 * unknown keys in the feed are stripped by zod, as they are upstream.
 *
 * Category B (process-local, not server data): a BehaviorSubject store, read
 * in React through src/hooks/app_store.ts.
 */
const versionSchema = z.object({
    version: z.string(),
    minOpenCloud: z.string().optional(),
    url: z.string(),
    filename: z.string().optional(),
});

const badgeSchema = z.object({
    label: z.string(),
    color: z.enum(['primary', 'success', 'danger']).optional().default('primary'),
});

const authorSchema = z.object({
    name: z.string(),
    email: z.string().optional(),
    url: z.string().optional(),
});

const imageSchema = z.object({
    url: z.string(),
    caption: z.string().optional(),
});

const resourceSchema = z.object({
    url: z.string(),
    label: z.string(),
    icon: z.string().optional(),
});

const rawAppSchema = z.object({
    id: z.string(),
    name: z.string(),
    subtitle: z.string(),
    badge: badgeSchema.optional(),
    description: z.string().optional(),
    license: z.string(),
    versions: z.array(versionSchema),
    authors: z.array(authorSchema),
    tags: z.array(z.string()),
    coverImage: imageSchema.optional(),
    screenshots: z.array(imageSchema).optional().default([]),
    resources: z.array(resourceSchema).optional().default([]),
});

const rawAppListSchema = z.object({
    apps: z.array(rawAppSchema),
});

/**
 * The repository upstream falls back to when config.json supplies none
 * (`web-app-app-store`'s setup: `if (applicationConfig?.repositories) ...
 * else setRepositories([awesome-apps])`). Internal apps receive no
 * applicationConfig in OpenCloud's bootstrap, so this is what the real web
 * client uses too.
 */
export const DEFAULT_REPOSITORIES: AppStoreRepository[] = [
    {
        name: 'awesome-apps',
        url: 'https://raw.githubusercontent.com/opencloud-eu/awesome-apps/main/webApps/apps.json',
    },
];

const DEFAULT_STATE: AppStoreState = {apps: [], loaded: false};

const subject = new BehaviorSubject<AppStoreState>(DEFAULT_STATE);

/** Read-only observation, mattermost's `observe()` half of a store's API. */
export const observeAppStore = () => subject.asObservable();

export const getAppStoreState = () => subject.value;

export const getAppById = (appId: string) => subject.value.apps.find((app) => app.id === appId);

export function setAppStoreApps(apps: App[]) {
    if (subject.value.apps === apps) {
        return;
    }
    subject.next({...subject.value, apps});
}

export function setAppStoreLoaded(loaded: boolean) {
    if (subject.value.loaded === loaded) {
        return;
    }
    subject.next({...subject.value, loaded});
}

/**
 * One repository index, parsed and flattened into the rows the screens
 * render. Upstream adds the owning repository and takes the first version as
 * the most recent one (the feed sorts newest first), then sorts by name.
 */
export function parseRepositoryApps(payload: unknown, repository: AppStoreRepository): App[] {
    return rawAppListSchema
        .parse(payload)
        .apps.map(
            (raw): App => ({
                ...raw,
                repository,
                mostRecentVersion: raw.versions[0],
            }),
        )
        .sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
}
