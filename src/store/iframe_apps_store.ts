import {BehaviorSubject} from 'rxjs';

export type IframeApp = {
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

type State = {list: IframeApp[]};

export const DEFAULT_ALLOW = 'clipboard-read; clipboard-write; fullscreen';

const DEFAULT_STATE: State = {list: []};

/**
 * Category B (process-local, not server data): the iframe apps the server
 * offers. Filled by loadIframeApps() from /api/apps after the app shell has
 * registered its extensions. Same shape as
 * refs/mattermost-mobile/app/store/fetching_thread_store.ts -- a
 * BehaviorSubject holding immutable state; every change is a `next()`.
 * Read it in React through `useIframeApps()` (src/hooks/iframe_apps.ts).
 */
const subject = new BehaviorSubject<State>(DEFAULT_STATE);

/** Read-only observation, mattermost's `observe()` half of a store's API. */
export const observeIframeApps = () => subject.asObservable();

export const getIframeAppsState = () => subject.value;

export const getIframeAppsList = () => subject.value.list;

export function setIframeAppsList(list: IframeApp[]) {
    subject.next({list: [...list]});
}

export const iframeAppFor = (id: string | undefined) => subject.value.list.find((app) => app.id === id);

export function resolveIframeUrl(app: IframeApp, server: string) {
    return app.url.startsWith('http') ? app.url : `${server.replace(/\/+$/, '')}${app.url}`;
}
