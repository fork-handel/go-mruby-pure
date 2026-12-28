import FileProviderDomain from '@modules/file-provider';
import {Platform} from 'react-native';

import DatabaseManager from '@plaatfm/core/database/manager';
import {subscribeActiveServers} from '@plaatfm/core/database/subscription/servers';
import {getServerCredentials} from '@plaatfm/core/utils/credentials';

import type ServersModel from '@plaatfm/core/database/models/app/servers';

type Sub = {unsubscribe(): void};

let running = false;
let serversSub: Sub | undefined;
let lastServers: ServersModel[] = [];

function serverLabel(server: ServersModel) {
    return server.displayName || server.url.replace(/^https?:\/\//, '');
}

async function publish(servers: ServersModel[]) {
    if (!FileProviderDomain?.publishWatch) {
        console.warn('plaat-watch native sender unavailable, rebuild the iPhone app');
        return;
    }
    const signedIn: Array<{id: string; name: string}> = [];
    for (const server of servers) {
        if (!/^https?:\/\//i.test(server.url)) continue;
        const credential = await getServerCredentials(server.url);
        if (credential) {
            signedIn.push({id: server.url, name: serverLabel(server)});
        }
    }
    signedIn.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
    const snapshot = {
        'watch.updatedAt': Math.floor(Date.now() / 1000),
        servers: signedIn,
    };
    if (__DEV__) {
        console.debug('plaat-watch snapshot', {servers: signedIn.length});
    }
    FileProviderDomain.publishWatch(snapshot);
}

/** Send the current signed-in server list to the paired Watch. */
export function startWatchSync() {
    if (Platform.OS !== 'ios' || running) {
        return;
    }
    running = true;
    serversSub = subscribeActiveServers?.((servers) => {
        lastServers = servers ?? [];
        void publish(lastServers).catch(() => console.warn('plaat-watch publish failed'));
    });
}

export function stopWatchSync() {
    serversSub?.unsubscribe();
    serversSub = undefined;
    lastServers = [];
    running = false;
    if (FileProviderDomain?.publishWatch) {
        FileProviderDomain.publishWatch({
            'watch.updatedAt': Math.floor(Date.now() / 1000),
            'watch.signOut': true,
            servers: [],
        });
    }
}

/** Re-read credentials and publish. Safe to call when tokens change. */
export function refreshWatchSync() {
    if (running) {
        void publish(lastServers).catch(() => console.warn('plaat-watch publish failed'));
    }
}
