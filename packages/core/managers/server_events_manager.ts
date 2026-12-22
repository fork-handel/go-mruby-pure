// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {subscribeToServerEvents} from '@plaatfm/core/client/rest/sse';
import {handleFirstConnect, handleReconnect} from '@plaatfm/core/commands/websocket';
import {handleServerEvent} from '@plaatfm/core/commands/websocket/event';
import {subscribeActiveServers} from '@plaatfm/core/database/subscription/servers';

/**
 * Owns the active server's SSE stream, OpenCloud's realtime transport.
 *
 * Mattermost's `WebsocketManager` owns websocket clients; OpenCloud pushes over
 * SSE (`subscribeToServerEvents`), so this manager follows the active server
 * row and swaps the stream when it changes. `init/app.ts` calls
 * `initServerEvents` once the app database and credentials are ready.
 */
class ServerEventsManagerSingleton {
    private serverEventsSubscription: {unsubscribe(): void} | undefined;
    private serverEventsUnsubscribe: (() => void) | undefined;
    private serverEventsServerUrl: string | undefined;
    private visibilityListener: (() => void) | undefined;

    public initServerEvents = () => {
        // Returning from the background: the stream may have been throttled
        // or dropped while hidden and missed events are not replayed, so
        // resync like a reconnect (spec 22.6). Web only; native runtimes
        // reconnect the stream instead and go through `handleReconnect`.
        if (typeof document !== 'undefined' && !this.visibilityListener) {
            this.visibilityListener = () => {
                if (document.visibilityState === 'visible' && this.serverEventsServerUrl) {
                    void handleReconnect(this.serverEventsServerUrl);
                }
            };
            document.addEventListener('visibilitychange', this.visibilityListener);
        }
        this.serverEventsSubscription?.unsubscribe();
        this.serverEventsSubscription = subscribeActiveServers((servers) => {
            const active = (servers ?? []).filter((s) => s.lastActiveAt > 0);
            const server = active.length
                ? active.reduce((a, b) => (b.lastActiveAt > a.lastActiveAt ? b : a))
                : undefined;
            this.setServerEventsServer(server?.url);
        });
    };

    private setServerEventsServer = (serverUrl: string | undefined) => {
        if (this.serverEventsServerUrl === serverUrl) {
            return;
        }
        this.serverEventsServerUrl = serverUrl;
        this.serverEventsUnsubscribe?.();
        this.serverEventsUnsubscribe = undefined;

        if (!serverUrl) {
            return;
        }

        this.serverEventsUnsubscribe = subscribeToServerEvents(
            serverUrl,
            (event) => {
                void handleServerEvent(serverUrl, event);
            },
            undefined,
            () => {
                void handleReconnect(serverUrl);
            },
        );
        void handleFirstConnect(serverUrl);
    };

    public cleanupServerEvents = () => {
        if (this.visibilityListener && typeof document !== 'undefined') {
            document.removeEventListener('visibilitychange', this.visibilityListener);
            this.visibilityListener = undefined;
        }
        this.serverEventsSubscription?.unsubscribe();
        this.serverEventsSubscription = undefined;
        this.serverEventsUnsubscribe?.();
        this.serverEventsUnsubscribe = undefined;
        this.serverEventsServerUrl = undefined;
    };
}

const ServerEventsManager = new ServerEventsManagerSingleton();
export default ServerEventsManager;
