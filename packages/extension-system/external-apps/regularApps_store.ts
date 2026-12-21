import {BehaviorSubject} from 'rxjs';

export type RegularApp = {
    id: string;
    url: string;
    allow?: string;
    /**
     * Where this app's extension config is served. Fetched at boot, so its
     * menus and panes exist before the frame has ever been opened -- layout is
     * config over HTTP, and only events go over the app channel.
     */
    config?: string;
};

type State = {list: RegularApp[]};

export const DEFAULT_ALLOW = 'clipboard-read; clipboard-write; fullscreen';

const DEFAULT_STATE: State = {list: []};

/**
 * Category B (process-local, not server data): the regular apps the server
 * offers. Filled by loadRegularApps() from /api/apps after the app shell has
 * registered its extensions. Same shape as
 * refs/mattermost-mobile/app/store/fetching_thread_store.ts -- a
 * BehaviorSubject holding immutable state; every change is a `next()`.
 * Read it in React through `useRegularApps()` (external-apps/useRegularApps.ts).
 */
const subject = new BehaviorSubject<State>(DEFAULT_STATE);

/** Read-only observation, mattermost's `observe()` half of a store's API. */
export const observeRegularApps = () => subject.asObservable();

export const getRegularAppsState = () => subject.value;

export const getRegularAppsList = () => subject.value.list;

export function setRegularAppsList(list: RegularApp[]) {
    subject.next({list: [...list]});
}

export const regularAppFor = (id: string | undefined) => subject.value.list.find((app) => app.id === id);

export function resolveRegularAppUrl(app: RegularApp, server: string) {
    return app.url.startsWith('http') ? app.url : `${server.replace(/\/+$/, '')}${app.url}`;
}
