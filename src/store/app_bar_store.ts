import {BehaviorSubject} from 'rxjs';

import type {PathSegmentType} from '@/components/adw/NautilusPathBar';

/**
 * What the header bar needs as data rather than as a component, so a native
 * header (ContentHeaderBar.gtk.tsx) can draw the path bar and the view menu
 * itself.
 */
export type AppBarState = {
    root: string;
    rootType?: PathSegmentType;
    path: string;
    /**
     * The drive `path` is relative to, when the open view is a folder you can
     * write to. Absent in Shares, Trash, a link and the search results -- there
     * is no one folder there, and nothing to create into.
     */
    driveId?: string;
    /**
     * DAV permission letters of the open folder, when the view resolved one
     * (the files route's own row). The create/upload menu reads them to
     * offer creation only where the folder is createable — upstream's
     * `currentFolder.canCreate()`.
     */
    folderPermissions?: string;
    views: {name: string; label: string}[];
};

const defaultState: AppBarState = {root: '', path: '/', views: []};

export const subject = new BehaviorSubject<AppBarState>(defaultState);

export const getAppBar = () => subject.value;

export const setAppBar = (state: AppBarState) => {
    subject.next(state);
};

/**
 * What a path bar crumb means, for the GTK shell. Its header is native, so it
 * invokes back into the page -- and a crumb's path is relative to the drive,
 * which only the view that owns the route can turn into a destination. Holding
 * the view's own `onNavigate` here is what keeps the two shells navigating
 * identically. A plain holder, not reactive state: a closure is not something
 * to snapshot.
 */
export const pathNavigator: {navigate?: (path: string) => void} = {};
