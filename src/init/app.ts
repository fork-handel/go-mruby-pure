// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {switchToServer} from '@plaatfm/core/commands/app/server';
import {logout} from '@plaatfm/core/commands/remote/session';
import '@/init/actions';
import DatabaseManager from '@plaatfm/core/database/manager';
import {getAllServerCredentials} from '@plaatfm/core/utils/credentials';
import {ensureShellSession} from '@plaatfm/core/auth/shell_auth';
import ManagedApp from '@plaatfm/core/managers/security_manager/managed_app';
import GlobalEventHandler from '@plaatfm/core/managers/global_event_handler';
import NetworkManager from '@plaatfm/core/managers/network_manager';
import SecurityManager from '@plaatfm/core/managers/security_manager';
import SessionAttributesManager from '@plaatfm/core/managers/session_attributes_manager';
import SessionManager from '@plaatfm/core/managers/session_manager';
import ServerEventsManager from '@plaatfm/core/managers/server_events_manager';
import {getActiveServer, queryAllActiveServers} from '@plaatfm/core/queries/app/servers';
import EphemeralStore from '@plaatfm/core/store/ephemeral_store';
import {resetRouteState} from '@plaatfm/core/store/route_store';
import {registerSecurityAlertActions} from '@plaatfm/core/utils/security/alerts';
import {getFullErrorMessage} from '@plaatfm/core/utils/errors';
import {logError} from '@plaatfm/core/utils/log';

// Controls whether the main initialization (database, etc...) is done, either on app launch
// or on the Share Extension, for example.
let baseAppInitialized = false;
let serverCredentials: ServerCredential[] = [];

// Fallback Polyfill for Promise.allSettle
Promise.allSettled =
    Promise.allSettled ||
    (<T>(promises: Array<Promise<T>>) =>
        Promise.all(
            promises.map((p) =>
                p
                    .then((value) => ({
                        status: 'fulfilled',
                        value,
                    }))
                    .catch((reason) => ({
                        status: 'rejected',
                        reason,
                    })),
            ),
        ));

export async function initialize() {
    // Alert buttons (logout / switch server) are injected here, the composition
    // root, so utils/security/alerts never imports the actions (require cycles).
    registerSecurityAlertActions({logout, switchToServer});

    if (!baseAppInitialized) {
        baseAppInitialized = true;
        try {
            await DatabaseManager.initAppDatabase();

            // The GTK shell owns the session there: adopt its token before the
            // credential and database scans so the webview boots signed in.
            const shellSession = await ensureShellSession();

            // Keystore entries with no matching active DB row are skipped (accepted vs listing every service).
            const activeUrls = ((await queryAllActiveServers()?.fetch()) ?? []).map((s) => s.url);
            if (shellSession && !activeUrls.includes(shellSession.serverUrl)) {
                activeUrls.push(shellSession.serverUrl);
            }

            serverCredentials = await getAllServerCredentials(activeUrls);

            await DatabaseManager.initServerDatabases(serverCredentials.map((c) => c.serverUrl));
            if (shellSession) {
                await DatabaseManager.setActiveServerDatabase(shellSession.serverUrl);
            }
            await NetworkManager.init(serverCredentials);

            // Session restore: a server database created at boot starts with
            // last_active_at = 0, but `withServerDatabase` renders the
            // best-matching row regardless, and the realtime manager follows
            // only the active row. Mattermost opens a websocket for every
            // credentialed server at boot (WebsocketManager.init); marking
            // the restored server active is the local equivalent, so the
            // rendered server is the subscribed one on a cold boot too.
            if (!shellSession && serverCredentials.length) {
                const credentialUrls = serverCredentials.map((c) => c.serverUrl);
                const active = await getActiveServer();
                const target = active && credentialUrls.includes(active.url) ? active.url : credentialUrls[0];
                await DatabaseManager.setActiveServerDatabase(target);
            }
        } catch (error) {
            baseAppInitialized = false;
            logError('initialize: failed', getFullErrorMessage(error));
            throw error;
        }
    }

    resetRouteState();
    EphemeralStore.setCurrentThreadId('');
    EphemeralStore.setProcessingNotification('');

    await SecurityManager.init();

    await SessionAttributesManager.syncStaticValues();

    GlobalEventHandler.init();
    ManagedApp.init();
    SessionManager.init();

    // OpenCloud's realtime transport is SSE: follow the active server row and
    // swap the stream when it changes.
    ServerEventsManager.initServerEvents();
}

export function cleanup() {
    ManagedApp.cleanup();
    GlobalEventHandler.cleanup();
    SecurityManager.cleanup();
    ServerEventsManager.cleanupServerEvents();
    SessionManager.cleanup();
}
