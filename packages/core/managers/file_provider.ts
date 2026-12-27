import {ExtensionStorage} from '@bacons/apple-targets';
import {AppState, Platform} from 'react-native';
import FileProviderDomain from '@modules/file-provider';
import {APP_GROUP, CLIENT_ID} from '@plaatfm/core/constants';
import DatabaseManager from '@plaatfm/core/database/manager';
import {subscribeActiveServers} from '@plaatfm/core/database/subscription/servers';
import {clearCachedServerCredentials, getServerCredentials} from '@plaatfm/core/utils/credentials';
import type ServersModel from '@plaatfm/core/database/models/app/servers';

let store: ExtensionStorage | null = null;
let lastServers: ServersModel[] = [];
let generation = 0;

// FileProvider rejects ":" and "/" in a domain identifier. Keep the original
// URL as the keychain key and map the encoded ID back to it in the App Group.
const domainId = (url: string) => encodeURIComponent(url);

/** Show the server domain as the Files location subtitle (the provider is the app). */
const displayName = (server: ServersModel) => {
    try {
        return new URL(server.url).host || server.url.replace(/^https?:\/\//, '');
    } catch {
        return server.url.replace(/^https?:\/\//, '');
    }
};

/**
 * The File Provider extension is a separate process that runs while the app is
 * closed, so it can't read the session from memory. Mirror it into the shared
 * App Group; the extension refreshes the access token itself from there
 * (`Session.swift`), which makes the App Group a two-way channel — see
 * `adoptExtensionTokens` for the way back.
 *
 * Ported off the old valtio session/accounts stores (specs/02 R2) onto the app
 * database server rows + keychain credentials.
 */
export function startFileProviderSync() {
    const domain = FileProviderDomain;
    if (Platform.OS !== 'ios' || !domain || store) return;
    store = new ExtensionStorage(APP_GROUP);

    const mirror = async (servers: ServersModel[], current: number) => {
        lastServers = servers;
        store!.set('clientId', CLIENT_ID);

        const active = servers
            .filter((server) => server.lastActiveAt > 0)
            .sort((a, b) => b.lastActiveAt - a.lastActiveAt)[0];
        store!.set('accountId', active?.url ?? '');
        store!.set('server', active?.url ?? '');

        // Not secret, so it belongs beside the account id rather than in the
        // keychain. Keyed by the server URL (the account identity the extension uses).
        for (const server of servers) {
            store!.set(`server:${server.url}`, server.url);
        }

        await syncDomains(domain, servers, current);
    };

    subscribeActiveServers?.((servers) => {
        const current = ++generation;
        void mirror(servers, current).catch(() => console.warn('plaat-fp domain sync failed'));
    });

    // The extension refreshes tokens while the app is closed, and LibreGraph
    // Connect rotates the refresh token when it does. Without reading those back,
    // our copy is stale the next time the app starts and refreshAsync fails with
    // invalid_grant — the extension would silently sign the app out.
    adoptExtensionTokens();
    AppState.addEventListener('change', (state) => {
        if (state === 'active') adoptExtensionTokens();
    });
}

/**
 * One NSFileProviderDomain per signed-in server, the way OpenCloud's iOS app
 * does it (FileProviderInterfaceManager.swift builds each domain from a
 * bookmark UUID). Files.app then shows each server as its own location
 * rather than nesting them under one.
 *
 * Reconciled against what the system actually has, not against what this
 * process remembers, or a domain left by a previous launch would never be
 * cleaned up.
 */
async function syncDomains(domain: typeof FileProviderDomain, servers: ServersModel[], current: number) {
    if (!domain) {
        return;
    }

    const signedIn: ServersModel[] = [];
    for (const server of servers) {
        // An encoded domain key is never a server or a second account.
        if (!/^https?:\/\//i.test(server.url)) continue;
        const credential = await getServerCredentials(server.url);
        if (current !== generation) {
            return;
        }
        if (credential) {
            signedIn.push(server);
        }
    }

    const existing = new Map((await domain.list()).map((d) => [d.identifier, d.displayName] as const));
    if (current !== generation) {
        return;
    }

    const wanted = new Map(signedIn.map((s) => [domainId(s.url), displayName(s)]));

    if (__DEV__) console.debug('plaat-fp domains', {registered: existing.size, signedIn: wanted.size});
    for (const [id, name] of wanted) {
        let operation = existing.get(id) === name ? 'resume' : 'add';
        try {
            if (operation === 'add') {
                await domain.add(id, name);
            }
            if (current !== generation) return;
            operation = 'resume';
            await domain.resume(id);
        } catch (error) {
            const failure = error as {code?: string; message?: string};
            const message = failure.message?.split(id).join('[domain]').split(decodeURIComponent(id)).join('[server]').slice(0, 320);
            console.warn('plaat-fp', operation, failure.code, message);
        }
        if (current !== generation) {
            return;
        }
    }

    for (const [id] of existing) {
        if (!wanted.has(id)) {
            await domain.remove(id).catch(() => {});
            if (current !== generation) {
                return;
            }
        }
    }
}

/** Takes whatever the extension rotated into the shared keychain. */
export function adoptExtensionTokens() {
    clearCachedServerCredentials();
    if (store && lastServers.length) {
        // Re-sync domains/metadata with fresh credentials.
        const domain = FileProviderDomain;
        if (domain && Platform.OS === 'ios') {
            const current = ++generation;
            void syncDomains(domain, lastServers, current).catch(() => console.warn('plaat-fp domain sync failed'));
        }
    }
}

/** Sign-out: unregister the domain so Files.app stops showing a dead OpenCloud entry. */
export function stopFileProviderSync() {
    const domain = FileProviderDomain;
    if (!domain || !store) return;

    // The tokens themselves are cleared from the keychain by clearSession().
    store.set('accountId', '');
    void (async () => {
        for (const d of await domain.list()) {
            await domain.remove(d.identifier).catch(() => {});
        }
    })();
}
