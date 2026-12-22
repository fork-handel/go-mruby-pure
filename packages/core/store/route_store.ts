import {BehaviorSubject, type Observable} from 'rxjs';

import {debug} from '@plaatfm/ui/debug';
import {startTrace, trace} from '@plaatfm/core/lib/traces';

/**
 * Where the shell is, as state rather than a hook, so a rule can read it
 * off-render. This is UI state, not navigation state: the navigator mirror
 * lives in `@plaatfm/core/store/navigation_store` and does one job (specs/11 P9).
 */
export type RouteState = {
    /** Full pathname, e.g. `/files/spaces/personal/docs`. */
    route: string;
    /** First path segment: whose screen is open. */
    app: string;
    /**
     * A file is open. AppWrapper sets it, because it is the one thing every
     * viewer and editor already goes through -- preview, pdf, epub, text and
     * the office frame alike. The shell hides the places sidebar and grows a
     * back button, as AdwHeaderBar does inside an AdwNavigationView.
     */
    viewing: boolean;
};

/**
 * What the back button does. An action, not a destination -- Adwaita's button
 * is `navigation.pop`, and an editor's close has to run its unsaved-changes
 * guard rather than being routed around. A plain holder, not proxy state: a
 * closure is not something to snapshot.
 */
export const viewerClose: {run?: () => void} = {};

const log = debug('plaat:state');

const defaultState: RouteState = {route: '', app: '', viewing: false};

const subject = new BehaviorSubject<RouteState>(defaultState);

export const observeRoute = (): Observable<RouteState> => subject.asObservable();

export const getNavigation = () => subject.value;

/** Entering a file view, and leaving it. Paired -- the caller undoes it. */
export function setViewing(close: () => void) {
    subject.next({...subject.value, viewing: true});
    viewerClose.run = close;
    return () => {
        subject.next({...subject.value, viewing: false});
        delete viewerClose.run;
    };
}

/**
 * The app a route belongs to: its first segment -- except for a regular app, which lives under
 * `/a/<id>` (and `/a/<id>/<view>`), where the app is `<id>`. Everything scoped to the current app
 * (the switcher's title, a contribution's default visibility) keys off this.
 */
export function appIdForRoute(route: string) {
    const [first = '', second] = route.split('/').filter(Boolean);
    return first === 'a' && second ? second : first;
}

export function setRoute(route: string) {
    const prev = subject.value;
    if (prev.route === route) {
        return;
    }
    const app = appIdForRoute(route);
    log('setRoute', app);
    // A trace per navigation: every request the new screen makes hangs off
    // this, so one trace is one thing the user did. Only the app is recorded:
    // the rest of the route is folder and file names.
    startTrace();
    trace('navigate', {app}, () => {});
    subject.next({
        ...prev,
        route,
        app,
    });
}

/** Test/teardown reset; not a navigation operation. */
export function resetRouteState() {
    subject.next(defaultState);
    delete viewerClose.run;
}
