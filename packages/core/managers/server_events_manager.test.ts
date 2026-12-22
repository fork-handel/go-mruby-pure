import {subscribeToServerEvents} from '@plaatfm/core/client/rest/sse';
import {subscribeActiveServers} from '@plaatfm/core/database/subscription/servers';
import {handleFirstConnect} from '@plaatfm/core/commands/websocket';
import {handleServerEvent} from '@plaatfm/core/commands/websocket/event';
import {getAbilitiesState, setPermissions} from '@plaatfm/core/store/abilities_store';
import {getCapabilitiesState, setCapabilitiesState} from '@plaatfm/core/store/capabilities_store';
import {getWebConfig, setWebConfig} from '@plaatfm/core/utils/web_config_store';
import {getNotificationsState, setNotifications} from '@plaatfm/core/store/notifications_store';

import ServerEventsManager from '@plaatfm/core/managers/server_events_manager';

type ServerRow = {url: string; lastActiveAt: number};

jest.mock('@plaatfm/core/client/rest/sse', () => ({
    subscribeToServerEvents: jest.fn(),
}));

jest.mock('@plaatfm/core/commands/websocket', () => ({
    handleFirstConnect: jest.fn(async () => undefined),
    handleReconnect: jest.fn(async () => undefined),
}));

jest.mock('@plaatfm/core/commands/websocket/event', () => ({
    handleServerEvent: jest.fn(),
}));

jest.mock('@plaatfm/core/database/subscription/servers', () => ({
    subscribeActiveServers: jest.fn(),
}));

describe('ServerEventsManager', () => {
    let observer: ((servers: ServerRow[]) => void) | undefined;
    let activeServersUnsubscribe: jest.Mock;
    let sseUnsubscribe: jest.Mock;
    let sseCallback: ((event: {type: string; data?: unknown}) => void) | undefined;

    beforeEach(() => {
        jest.clearAllMocks();
        ServerEventsManager.cleanupServerEvents();

        activeServersUnsubscribe = jest.fn();
        observer = undefined;
        (subscribeActiveServers as jest.Mock).mockImplementation((cb) => {
            observer = cb;
            return {unsubscribe: activeServersUnsubscribe};
        });

        sseUnsubscribe = jest.fn();
        sseCallback = undefined;
        (subscribeToServerEvents as jest.Mock).mockImplementation((_url, cb) => {
            sseCallback = cb;
            return sseUnsubscribe;
        });
    });

    afterEach(() => {
        ServerEventsManager.cleanupServerEvents();
    });

    it('follows the server with the highest lastActiveAt', () => {
        ServerEventsManager.initServerEvents();
        observer?.([
            {url: 'https://a.example', lastActiveAt: 1},
            {url: 'https://b.example', lastActiveAt: 5},
            {url: 'https://logged-out.example', lastActiveAt: 0},
        ]);

        expect(subscribeToServerEvents).toHaveBeenCalledTimes(1);
        expect(subscribeToServerEvents).toHaveBeenCalledWith(
            'https://b.example',
            expect.any(Function),
            undefined,
            expect.any(Function),
        );
        expect(handleFirstConnect).toHaveBeenCalledWith('https://b.example');
    });

    it('swaps the stream when the active server changes', () => {
        ServerEventsManager.initServerEvents();
        observer?.([{url: 'https://a.example', lastActiveAt: 1}]);
        observer?.([
            {url: 'https://a.example', lastActiveAt: 1},
            {url: 'https://b.example', lastActiveAt: 5},
        ]);

        expect(sseUnsubscribe).toHaveBeenCalled();
        expect(subscribeToServerEvents).toHaveBeenLastCalledWith(
            'https://b.example',
            expect.any(Function),
            undefined,
            expect.any(Function),
        );
        expect(handleFirstConnect).toHaveBeenLastCalledWith('https://b.example');
    });

    it('does not resubscribe when the same server re-emits', () => {
        ServerEventsManager.initServerEvents();
        observer?.([{url: 'https://a.example', lastActiveAt: 1}]);
        observer?.([{url: 'https://a.example', lastActiveAt: 1}]);

        expect(subscribeToServerEvents).toHaveBeenCalledTimes(1);
        expect(handleFirstConnect).toHaveBeenCalledTimes(1);
    });

    it('keeps per-server stores on a switch and stops the stream with no active server', () => {
        setPermissions('https://a.example', ['Favorites.List.own']);
        setCapabilitiesState('https://a.example', {capabilities: {files: {tags: true}} as any});
        setWebConfig('https://a.example', {yjsServerUrl: 'wss://yjs.example'});
        setNotifications('https://a.example', [{id: 'n1'} as any]);

        ServerEventsManager.initServerEvents();
        observer?.([{url: 'https://a.example', lastActiveAt: 1}]);
        observer?.([{url: 'https://a.example', lastActiveAt: 0}]);

        expect(sseUnsubscribe).toHaveBeenCalled();
        // Server-scoped stores are keyed, not reset on a switch: each server
        // keeps its own state.
        expect(getAbilitiesState('https://a.example').permissions).toEqual(['Favorites.List.own']);
        expect(getCapabilitiesState('https://a.example').capabilities).toEqual({files: {tags: true}});
        expect(getWebConfig('https://a.example').yjsServerUrl).toBe('wss://yjs.example');
        expect(getNotificationsState('https://a.example').notifications).toEqual([{id: 'n1'}]);
        expect(subscribeToServerEvents).toHaveBeenCalledTimes(1);
    });

    it('dispatches stream events for the subscribed server', () => {
        ServerEventsManager.initServerEvents();
        observer?.([{url: 'https://a.example', lastActiveAt: 1}]);
        const event = {type: 'space-created', data: {id: 's1'}};
        sseCallback?.(event);

        expect(handleServerEvent).toHaveBeenCalledWith('https://a.example', event);
    });

    it('cleanup unsubscribes from the server list and the stream', () => {
        ServerEventsManager.initServerEvents();
        observer?.([{url: 'https://a.example', lastActiveAt: 1}]);
        ServerEventsManager.cleanupServerEvents();

        expect(activeServersUnsubscribe).toHaveBeenCalled();
        expect(sseUnsubscribe).toHaveBeenCalled();
    });
});
