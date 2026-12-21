import {DEFAULT_REPOSITORIES, parseRepositoryApps, setAppStoreApps, setAppStoreLoaded} from '@/store/app_store_store';
import {getFullErrorMessage} from '@/utils/errors';
import {logDebug} from '@/utils/log';

import type {App, AppStoreRepository} from '@/components/logged_in/app-store/types';

let pending: Promise<void> | undefined;

async function fetchRepository(repository: AppStoreRepository): Promise<App[]> {
    try {
        const response = await fetch(repository.url);
        return parseRepositoryApps(await response.json(), repository);
    } catch (error) {
        // Upstream logs and drops a broken repository instead of failing the
        // whole store: one unreachable index must not hide the others.
        logDebug('error on loadAppStore', getFullErrorMessage(error), repository.name);
        return [];
    }
}

/**
 * Ported from web-app-app-store's piniaStores/apps.ts `loadApps`: fetch every
 * repository index, flatten them, and hand the list to the store.
 *
 * Single-flight: the list and the details screen both mount before the first
 * fetch settles, and two concurrent loads would race their `setApps`. A
 * completed load is not cached -- upstream reloads on every visit to the app,
 * so a re-visit refreshes a changed index while the old list stays on screen
 * until the new one arrives.
 */
export function loadAppStore(repositories: AppStoreRepository[] = DEFAULT_REPOSITORIES): Promise<void> {
    if (pending) {
        return pending;
    }
    pending = Promise.all(repositories.map(fetchRepository))
        .then((lists) => {
            setAppStoreApps(lists.flat());
        })
        .finally(() => {
            setAppStoreLoaded(true);
            pending = undefined;
        });
    return pending;
}
