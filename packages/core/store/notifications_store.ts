import {BehaviorSubject} from 'rxjs';

import type {Notification} from '@plaatfm/core/client/rest/ocs';

export type NotificationsState = {
    notifications: Notification[];
    loading: boolean;
};

const DEFAULT_STATE: NotificationsState = {
    notifications: [],
    loading: false,
};

/**
 * Category B-ish cache for server notifications (no WatermelonDB model exists).
 *
 * Server-scoped, so it is keyed by `serverUrl` like
 * refs/mattermost-mobile/app/store/team_load_store.ts -- each server keeps its
 * own state and an account switch cannot leak one server's notifications into
 * another's UI. Every update is immutable via `next()`.
 *
 * Read in React through `useNotifications(serverUrl)`
 * (src/hooks/notifications.ts). Updated by `src/actions/remote/notification.ts`.
 */
const subjects: {[serverUrl: string]: BehaviorSubject<NotificationsState>} = {};

export const getNotificationsSubject = (serverUrl: string) => {
    if (!subjects[serverUrl]) {
        subjects[serverUrl] = new BehaviorSubject(DEFAULT_STATE);
    }
    return subjects[serverUrl];
};

export const getNotificationsState = (serverUrl: string) => getNotificationsSubject(serverUrl).value;

export function setNotificationsState(serverUrl: string, next: Partial<NotificationsState>) {
    const subject = getNotificationsSubject(serverUrl);
    const prev = subject.value;
    const merged = {...prev, ...next};
    if (merged.notifications === prev.notifications && merged.loading === prev.loading) {
        return;
    }
    subject.next(merged);
}

export function setNotifications(serverUrl: string, notifications: Notification[]) {
    setNotificationsState(serverUrl, {notifications});
}

/**
 * Drops a terminated session's cache. Unlike the old global reset this is
 * scoped to one server: another account's notifications keep their state.
 */
export function removeNotifications(serverUrl: string) {
    const subject = subjects[serverUrl];
    delete subjects[serverUrl];
    subject?.next(DEFAULT_STATE);
}
