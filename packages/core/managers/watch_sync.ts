import {ExtensionStorage} from '@bacons/apple-targets';
import {Platform} from 'react-native';

import {APP_GROUP} from '@plaatfm/core/constants';
import DatabaseManager from '@plaatfm/core/database/manager';
import {subscribeActiveServers} from '@plaatfm/core/database/subscription/servers';
import {observeDrives} from '@plaatfm/core/queries/servers/drive';
import {getNotificationsSubject} from '@plaatfm/core/store/notifications_store';

import type ServersModel from '@plaatfm/core/database/models/app/servers';

type Sub = {unsubscribe(): void};

let store: ExtensionStorage | null = null;
let serversSub: Sub | undefined;
let drivesSub: Sub | undefined;
let notificationsSub: Sub | undefined;
let activeServerUrl: string | undefined;

const serverLabel = (server: ServersModel) => server.displayName || server.url.replace(/^https?:\/\//, '');

function clearWatchState() {
    if (!store) {
        return;
    }
    store.set('watch.serverDisplayName', '');
    store.set('watch.quotaUsed', -1);
    store.set('watch.quotaTotal', -1);
    store.set('watch.notifications', []);
    store.set('watch.updatedAt', Math.floor(Date.now() / 1000));
}

function setActiveServer(server: ServersModel | undefined) {
    const nextUrl = server?.url;
    if (nextUrl === activeServerUrl && drivesSub && notificationsSub) {
        // Name can change even when the active server stays the same.
        if (store && server) {
            store.set('watch.serverDisplayName', serverLabel(server));
            store.set('watch.updatedAt', Math.floor(Date.now() / 1000));
        }
        return;
    }

    activeServerUrl = nextUrl;
    drivesSub?.unsubscribe();
    drivesSub = undefined;
    notificationsSub?.unsubscribe();
    notificationsSub = undefined;

    if (!store) {
        return;
    }

    if (!server) {
        clearWatchState();
        return;
    }

    store.set('watch.serverDisplayName', serverLabel(server));
    store.set('watch.quotaUsed', -1);
    store.set('watch.quotaTotal', -1);
    store.set('watch.notifications', []);
    store.set('watch.updatedAt', Math.floor(Date.now() / 1000));

    const serverDatabase = DatabaseManager.serverDatabases[server.url]?.database;
    if (serverDatabase) {
        drivesSub = observeDrives(serverDatabase).subscribe((drives) => {
            const personal = drives.find((drive) => drive.driveType === 'personal') ?? drives[0];
            const used = personal?.quotaUsed;
            const total = personal?.quotaTotal;
            store?.set('watch.quotaUsed', typeof used === 'number' && Number.isFinite(used) ? used : -1);
            store?.set('watch.quotaTotal', typeof total === 'number' && Number.isFinite(total) ? total : -1);
            store?.set('watch.updatedAt', Math.floor(Date.now() / 1000));
        });
    }

    notificationsSub = getNotificationsSubject(server.url).subscribe((state) => {
        const notifications = state.notifications.slice(0, 20).map((n) => ({
            notification_id: n.notification_id,
            subject: n.subject || '',
            message: n.message || '',
            datetime: n.datetime || '',
        }));
        store?.set('watch.notifications', notifications);
        store?.set('watch.updatedAt', Math.floor(Date.now() / 1000));
    });
}

/**
 * Mirrors a tiny, non-secret snapshot of the active account into the shared
 * App Group so the watchOS companion can render status + notifications without
 * networking or its own credentials. Read by targets/watch/content.swift.
 */
export function startWatchSync() {
    if (Platform.OS !== 'ios' || store) {
        return;
    }
    store = new ExtensionStorage(APP_GROUP);

    serversSub = subscribeActiveServers?.((servers) => {
        const active = (servers ?? [])
            .filter((server) => server.lastActiveAt > 0)
            .sort((a, b) => b.lastActiveAt - a.lastActiveAt)[0];
        setActiveServer(active);
    });
}

export function stopWatchSync() {
    serversSub?.unsubscribe();
    serversSub = undefined;
    drivesSub?.unsubscribe();
    drivesSub = undefined;
    notificationsSub?.unsubscribe();
    notificationsSub = undefined;
    activeServerUrl = undefined;
    clearWatchState();
    store = null;
}
