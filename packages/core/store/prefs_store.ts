import AsyncStorage from '@react-native-async-storage/async-storage';
import {BehaviorSubject} from 'rxjs';

/** The three folder views OpenCloud registers in `useFolderViews.ts`. */
export type ViewMode = 'resource-table-condensed' | 'resource-table' | 'resource-tiles';

export type Prefs = {
    sortBy: 'name' | 'size' | 'mtime';
    sortDir: 'asc' | 'desc';
    showHiddenFiles: boolean;
    viewMode: ViewMode;
    /**
     * Shares > "Shares" / "Hidden Shares". Lives here so the header bar can
     * render the filter without the screen handing state up.
     */
    sharesVisibility: 'visible' | 'hidden';
    /** resourcesStore's `areWebDavDetailsShown`: the Details panel's WebDAV rows. */
    webDavDetails: boolean;
};

const DEFAULTS: Prefs = {
    sortBy: 'name',
    sortDir: 'asc',
    showHiddenFiles: false,
    viewMode: 'resource-table',
    sharesVisibility: 'visible',
    webDavDetails: true,
};

const KEY = 'prefs';

const isViewMode = (value: unknown): value is ViewMode =>
    value === 'resource-table-condensed' || value === 'resource-table' || value === 'resource-tiles';

const isSortBy = (value: unknown): value is Prefs['sortBy'] =>
    value === 'name' || value === 'size' || value === 'mtime';

const isSortDir = (value: unknown): value is Prefs['sortDir'] => value === 'asc' || value === 'desc';

const isSharesVisibility = (value: unknown): value is Prefs['sharesVisibility'] =>
    value === 'visible' || value === 'hidden';

function sanitize(raw: unknown): Prefs {
    if (!raw || typeof raw !== 'object') {
        return DEFAULTS;
    }
    const value = raw as Partial<Record<keyof Prefs, unknown>>;
    return {
        sortBy: isSortBy(value.sortBy) ? value.sortBy : DEFAULTS.sortBy,
        sortDir: isSortDir(value.sortDir) ? value.sortDir : DEFAULTS.sortDir,
        showHiddenFiles: typeof value.showHiddenFiles === 'boolean' ? value.showHiddenFiles : DEFAULTS.showHiddenFiles,
        viewMode: isViewMode(value.viewMode) ? value.viewMode : DEFAULTS.viewMode,
        sharesVisibility: isSharesVisibility(value.sharesVisibility)
            ? value.sharesVisibility
            : DEFAULTS.sharesVisibility,
        webDavDetails: typeof value.webDavDetails === 'boolean' ? value.webDavDetails : DEFAULTS.webDavDetails,
    };
}

/**
 * Category B (process-local, persisted): user UI preferences.
 * Same shape as refs/mattermost-mobile/app/store/fetching_thread_store.ts --
 * a BehaviorSubject holding immutable state; every change is a `next()` with
 * a new object, never an in-place mutation. Read it in React through
 * `usePrefs()` (src/hooks/prefs.ts).
 *
 * Web keeps view mode and sort in the URL (`useRouteQuery('view-mode')`,
 * `'tiles-size'`, `useSort`). A query string is meaningless on iOS and
 * Android -- there is no address bar to carry it and no link to paste it
 * into -- so these live here and persist instead.
 */
export const subject = new BehaviorSubject<Prefs>(DEFAULTS);

export const getPrefs = () => subject.value;

export function setViewMode(viewMode: Prefs['viewMode']) {
    if (subject.value.viewMode === viewMode) {
        return;
    }
    subject.next({...subject.value, viewMode});
}

/** Sorting by the field already sorted flips the direction, as the web list header does. */
export function setSort(sortBy: Prefs['sortBy']) {
    const current = subject.value;
    if (current.sortBy === sortBy) {
        subject.next({...current, sortDir: current.sortDir === 'asc' ? 'desc' : 'asc'});
        return;
    }
    subject.next({...current, sortBy, sortDir: 'asc'});
}

export function toggleHiddenFiles() {
    const current = subject.value;
    subject.next({...current, showHiddenFiles: !current.showHiddenFiles});
}

export function setSharesVisibility(sharesVisibility: Prefs['sharesVisibility']) {
    if (subject.value.sharesVisibility === sharesVisibility) {
        return;
    }
    subject.next({...subject.value, sharesVisibility});
}

/** The Details panel's WebDAV rows, upstream's `areWebDavDetailsShown`. */
export function setWebDavDetails(webDavDetails: boolean) {
    if (subject.value.webDavDetails === webDavDetails) {
        return;
    }
    subject.next({...subject.value, webDavDetails});
}

/**
 * AsyncStorage rather than MMKV or localStorage: it is the one key/value store
 * that works on iOS, Android and web. Reads are async, so the app starts on the
 * defaults and swaps in the stored values a tick later -- awaiting this at the
 * root would mean a blank frame for a preference nobody notices arriving late.
 */
void AsyncStorage.getItem(KEY)
    .then((raw) => {
        if (!raw) {
            return;
        }
        subject.next(sanitize(JSON.parse(raw)));
    })
    .catch(() => {
        // no storage / corrupt value: stay on defaults
    })
    .finally(() => {
        subject.subscribe((state) => {
            AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
        });
    });
